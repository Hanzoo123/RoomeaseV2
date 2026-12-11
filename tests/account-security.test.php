<?php
// Integration test for a disposable local API with a captured test mailbox.
// Run inside the isolated PHP test server container. See docs/account-security.md.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

const TEST_API = 'http://127.0.0.1:9080/backend/api';
const MAIL_CAPTURE = '/tmp/qa-mail';

function check($condition, $message)
{
  if (!$condition) throw new RuntimeException($message);
}

final class TestBrowser
{
  private $handle;
  private $csrf = '';

  public function __construct()
  {
    $this->handle = curl_init();
    curl_setopt_array($this->handle, [
      CURLOPT_RETURNTRANSFER => true, CURLOPT_COOKIEFILE => '', CURLOPT_TIMEOUT => 10,
      CURLOPT_PROXY => '',
    ]);
    $this->request('GET', '/auth/me');
  }

  public function prepare($method, $path, $data = null)
  {
    curl_setopt_array($this->handle, [
      CURLOPT_URL => TEST_API . $path,
      CURLOPT_POSTFIELDS => $data === null ? '' : json_encode($data, JSON_THROW_ON_ERROR),
      CURLOPT_CUSTOMREQUEST => $method,
      CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'X-CSRF-Token: ' . $this->csrf],
    ]);
    return $this->handle;
  }

  public function request($method, $path, $data = null, $expected = 200)
  {
    $raw = curl_exec($this->prepare($method, $path, $data));
    $actual = curl_getinfo($this->handle, CURLINFO_RESPONSE_CODE);
    check($actual === $expected, "$method $path expected $expected, received $actual");
    $response = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
    check($response['ok'] === ($expected < 400), "$method $path returned an unexpected envelope");
    $this->csrf = $response['data']['csrfToken'] ?? $this->csrf;
    return $response['data'] ?? null;
  }

  public function rememberCookie()
  {
    foreach (curl_getinfo($this->handle, CURLINFO_COOKIELIST) as $line) {
      if (explode("\t", $line)[5] === 'ROOMEASE_REMEMBER') return $line;
    }
    throw new RuntimeException('Expected a persistent login cookie');
  }

  public function prepareRestore($line)
  {
    curl_setopt($this->handle, CURLOPT_COOKIELIST, $line);
    return $this->handle; // The last request on a fresh browser is GET /auth/me.
  }

  public function restoreCookie($line)
  {
    curl_setopt($this->handle, CURLOPT_COOKIELIST, $line);
    return $this->request('GET', '/auth/me')['user'];
  }
}

function parallelResponses($handles)
{
  $multi = curl_multi_init();
  foreach ($handles as $handle) curl_multi_add_handle($multi, $handle);
  do {
    check(curl_multi_exec($multi, $active) === CURLM_OK, 'Parallel request failed');
    if ($active) curl_multi_select($multi);
  } while ($active);
  $responses = [];
  foreach ($handles as $handle) {
    $responses[] = [
      curl_getinfo($handle, CURLINFO_RESPONSE_CODE),
      json_decode(curl_multi_getcontent($handle), true, 512, JSON_THROW_ON_ERROR),
    ];
    curl_multi_remove_handle($multi, $handle);
  }
  return $responses;
}

function capturedMessage($to, $subject)
{
  $lines = array_reverse(file(MAIL_CAPTURE, FILE_IGNORE_NEW_LINES));
  foreach ($lines as $line) {
    [$recipient, $title, $text] = json_decode($line, true, 512, JSON_THROW_ON_ERROR);
    if ($recipient === $to && $title === $subject) return $text;
  }
  throw new RuntimeException("Missing test message: $subject");
}

function codeFor($to, $subject)
{
  check(preg_match('/\b[0-9]{6}\b/', capturedMessage($to, $subject), $match) === 1, 'Missing confirmation code');
  return $match[0];
}

$suffix = bin2hex(random_bytes(8));
$email = "before-$suffix@example.test";
$newEmail = "after-$suffix@example.test";
$password = 'Qa!' . bin2hex(random_bytes(16)) . '1';
$next = $password . 'x';
$browser = new TestBrowser();
$boarder = ['name' => 'Test Boarder', 'email' => $email, 'phone' => '09171234567'];
$browser->request('POST', '/auth/register', $boarder + ['password' => $password, 'role' => 'boarder'], 201);
$boarder['email'] = $newEmail;
$browser->request('PATCH', '/me', $boarder, 422);
$browser->request('POST', '/me/email-change', ['email' => $newEmail, 'current' => 'incorrect'], 422);
$browser->request('POST', '/me/email-change', ['email' => $newEmail, 'current' => $password]);
check($browser->request('GET', '/auth/me')['user']['email'] === $email, 'Pending change replaced the active email');
$browser->request('PATCH', '/me', $boarder + ['emailCode' => '000000'], 422);
$oldGrant = verifiedReset($browser, $email);
$code = codeFor($newEmail, 'Confirm your RoomEase email change');
$updated = $browser->request('PATCH', '/me', $boarder + ['emailCode' => $code]);
check($updated['user']['email'] === $newEmail, 'Confirmed email was not saved');
capturedMessage($email, 'Your RoomEase recovery email changed');
$browser->request('POST', '/auth/reset', ['email' => $newEmail, 'token' => $oldGrant, 'password' => $next], 422);
echo "PASS email change requires fresh credentials and delivery to the new mailbox; old mailbox notified\n";

$remember = $browser->rememberCookie();
$devices = [new TestBrowser(), new TestBrowser()];
$handles = array_map(fn($device) => $device->prepareRestore($remember), $devices);
$winners = [];
foreach (parallelResponses($handles) as $i => [$status, $reply]) {
  check($status === 200 && $reply['ok'], 'Persistent login returned an error');
  if ($reply['data']['user'] !== null) {
    check($reply['data']['user']['email'] === $newEmail, 'Wrong remembered account');
    $winners[] = $devices[$i];
  }
}
check(count($winners) === 1, 'Expected exactly one successful persistent login');
$replacement = $winners[0]->rememberCookie();
check($replacement !== $remember, 'Persistent cookie did not rotate');
check((new TestBrowser())->restoreCookie($remember) === null, 'An already-consumed persistent cookie was accepted');
echo "PASS persistent login rotation and single redemption\n";

function verifiedReset($browser, $email)
{
  $browser->request('POST', '/auth/forgot', ['email' => $email]);
  $body = ['email' => $email, 'code' => codeFor($email, 'Your RoomEase password code')];
  // Shorten only this fixture's window so an accidental expiry extension is observable.
  $db = new PDO('mysql:host=127.0.0.1;dbname=roomease', 'root', '');
  $db->prepare('UPDATE password_resets r JOIN users u ON u.user_id = r.user_id
    SET r.expires_at = r.expires_at - INTERVAL 8 MINUTE WHERE u.email = ? AND r.used_at IS NULL')->execute([$email]);
  $expiry = $db->prepare('SELECT expires_at FROM password_resets JOIN users USING (user_id)
    WHERE email = ? AND used_at IS NULL');
  $expiry->execute([$email]);
  $deadline = $expiry->fetchColumn();
  $devices = [new TestBrowser(), new TestBrowser()];
  $handles = array_map(fn($device) => $device->prepare('POST', '/auth/verify-code', $body), $devices);
  $grants = [];
  foreach (parallelResponses($handles) as [$status, $reply]) {
    if ($status === 200) $grants[] = $reply['data']['token'];
    else check(in_array($status, [422, 429], true), 'Unexpected code verification error');
  }
  check(count($grants) === 1, 'Expected exactly one reset grant');
  $expiry->execute([$email]);
  check($deadline && $expiry->fetchColumn() === $deadline, 'Verification extended the reset deadline');
  $browser->request('POST', '/auth/verify-code', $body, 422);
  return $grants[0];
}

$token = verifiedReset($browser, $newEmail);
$browser->request('POST', '/me/password', ['current' => $password, 'next' => $next]);
$reset = ['email' => $newEmail, 'password' => $password];
$browser->request('POST', '/auth/reset', $reset + ['token' => $token], 422);
check((new TestBrowser())->restoreCookie($replacement) === null, 'Password change left an old remember cookie valid');
$browser->request('POST', '/auth/forgot', ['email' => $newEmail]);
$pendingCode = codeFor($newEmail, 'Your RoomEase password code');
$browser->request('POST', '/me/password', ['current' => $next, 'next' => $next . '2']);
$browser->request('POST', '/auth/verify-code', ['email' => $newEmail, 'code' => $pendingCode], 422);
echo "PASS password change revokes pending codes, verified tokens and old devices\n";

$grant = verifiedReset($browser, $newEmail);
$devices = [new TestBrowser(), new TestBrowser()];
$handles = array_map(fn($device) => $device->prepare('POST', '/auth/reset', $reset + ['token' => $grant]), $devices);
$statuses = array_column(parallelResponses($handles), 0);
sort($statuses);
check($statuses === [200, 422], 'Expected exactly one password reset');
check($browser->request('GET', '/auth/me')['user'] === null, 'Password reset left the old session active');
echo "PASS reset codes and tokens are single use; password reset expires existing sessions\n";
