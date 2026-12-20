<?php
// Integration test for a disposable local API with a captured test mailbox.
// Run inside the isolated PHP test server container. See docs/account-security.md.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

require_once __DIR__ . '/api-fixture.php';

$suffix = bin2hex(random_bytes(8));
$email = "before-$suffix@example.test";
$newEmail = "after-$suffix@example.test";
$password = 'Qa!' . bin2hex(random_bytes(16)) . '1';
$next = $password . 'x';
$browser = new TestBrowser();
$boarder = ['name' => 'Test Boarder', 'email' => $email, 'phone' => '09171234567'];
$browser->register($boarder + ['password' => $password, 'role' => 'boarder']);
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
