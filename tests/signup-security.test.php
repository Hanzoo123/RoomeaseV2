<?php
// The disposable Docker fixture starts this test on a clean schema.
require_once __DIR__ . '/api-fixture.php';

$db = new PDO('mysql:host=127.0.0.1;dbname=roomease', 'root', '');
$person = ['name' => 'Signup Fixture', 'role' => 'boarder', 'phone' => '09171234567',
  'password' => 'Example#2' . bin2hex(random_bytes(16)), 'email' => 'signup@example.test'];
$email = $person['email'];
$browser = new TestBrowser();
$other = new TestBrowser();

// Check storage and expiry without sleeping or providing a clock override in the application.
$expiry = ['email' => 'expiry@example.test'] + $person;
$code = $browser->signupCode($expiry['email']);
$cookies = curl_getinfo($browser->prepare('GET', '/auth/me'), CURLINFO_COOKIELIST);
foreach ($cookies as $line) {
  $fields = explode("\t", $line);
  if ($fields[5] === 'ROOMEASE_API') $id = $fields[6];
}
check(isset($id), 'Missing fixture session');
session_id($id);
session_start();
$pending = $_SESSION['signup_code'];
check(password_verify($code, $pending['hash']) && !in_array($code, $pending, true), 'Expected only a code hash');
check($pending['expires'] > time() && $pending['expires'] <= time() + 600, 'Wrong signup code lifetime');
$_SESSION['signup_code']['expires'] = time() - 1;
session_write_close();
$browser->request('POST', '/auth/register', $expiry + ['emailCode' => $code], 422);
echo "PASS signup stores a hash and rejects expired codes\n";

$browser->request('POST', '/auth/register-code', ['email' => 'invalid'], 422);
$request = $browser->prepare('POST', '/auth/register-code', ['email' => $email]);
curl_setopt($request, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
check(parallelResponses([$request])[0][0] === 403, 'Signup code delivery requires CSRF');
$browser->request('POST', '/auth/register', $person, 422);
$browser->request('POST', '/auth/register', $person + ['emailCode' => '123456'], 422);
$code = $browser->signupCode($email);
$other->request('POST', '/auth/register', $person + ['emailCode' => $code], 422);
$browser->request('POST', '/auth/register', ['email' => 'another@example.test', 'emailCode' => $code] + $person, 422);
$other->request('POST', '/auth/register-code', ['email' => strtoupper($email)], 429);
check((int) $db->query('SELECT COUNT(*) FROM users')->fetchColumn() === 0, 'Unverified account created');
check($browser->request('GET', '/auth/me')['user'] === null, 'Signed in before verification');
echo "PASS signup requires CSRF, the original browser session and the exact email\n";

// Advance the send window in just the test database.
$advance = $db->prepare("UPDATE login_attempts SET attempted_at = attempted_at - INTERVAL 61 SECOND
  WHERE kind = 'register' AND identifier = ?");
$advance->execute([$email]);
$replacement = $browser->signupCode($email);
if ($code !== $replacement) $browser->request('POST', '/auth/register', $person + ['emailCode' => $code], 422);
$verified = $person + ['emailCode' => $replacement];
$account = $browser->request('POST', '/auth/register', $verified, 201);
check($account['user']['email'] === $email, 'Signup returned the wrong account');
$browser->request('POST', '/auth/register', $verified, 422);
$advance->execute([$email]);
$existing = $person + ['emailCode' => $other->signupCode($email)];
$other->request('POST', '/auth/register', $existing, 409);
$other->request('POST', '/auth/register', $existing, 422);
$advance->execute([$email]);
$other->request('POST', '/auth/register-code', ['email' => strtoupper($email)], 429);
echo "PASS signup replacement, verified creation, single use and shared email limits\n";

$wrong = ['email' => 'attempts@example.test'] + $person;
$code = $other->signupCode($wrong['email']);
for ($i = 1; $i <= 5; ++$i) {
  $other->request('POST', '/auth/register', $wrong + ['emailCode' => '000000'], $i === 5 ? 429 : 422);
}
$other->request('POST', '/auth/register', $wrong + ['emailCode' => $code], 422);
touch('/tmp/qa-mail-disabled');
try {
  $other->request('POST', '/auth/register-code', ['email' => $wrong['email']], 429);
  $failed = ['email' => 'failed@example.test'] + $person;
  [$status, $payload] = parallelResponses([$other->prepare('POST', '/auth/register-code', $failed)])[0];
  check($status === 503 && !str_contains(json_encode($payload), 'SMTP') && !preg_match('/[0-9]{6}/', json_encode($payload)),
    'Mail failure leaked private data or returned success');
  $other->request('POST', '/auth/register', $failed + ['emailCode' => '000000'], 422);
} finally {
  unlink('/tmp/qa-mail-disabled');
}
check((int) $db->query('SELECT COUNT(*) FROM users')->fetchColumn() === 1, 'Unexpected signup');
echo "PASS five attempts invalidate a code and failed delivery keeps signup unavailable\n";

// Two tabs reuse one browser's session. The winner rotates its session id and
// CSRF token, so the second request can be rejected before it reaches the route.
$shared = new TestBrowser();
$sharedAddress = 'shared@example.test';
$submission = ['email' => $sharedAddress, 'emailCode' => $shared->signupCode($sharedAddress)] + $person;
$first = $shared->prepare('POST', '/auth/register', $submission);
$second = curl_copy_handle($first);
foreach (curl_getinfo($first, CURLINFO_COOKIELIST) as $line) curl_setopt($second, CURLOPT_COOKIELIST, $line);
$statuses = array_column(parallelResponses([$first, $second]), 0);
sort($statuses);
check($statuses === [201, 403] || $statuses === [201, 422], 'Expected a single successful signup, received ' . implode(', ', $statuses));
echo "PASS concurrent signup submissions redeem one code only once\n";

$requests = [];
foreach (['parallel@example.test', 'PARALLEL@example.test'] as $address) {
  $requests[] = (new TestBrowser())->prepare('POST', '/auth/register-code', ['email' => $address]);
}
$responses = parallelResponses($requests);
$statuses = array_column($responses, 0);
sort($statuses);
check($statuses === [200, 429], 'Two simultaneous sends escaped the cooldown');
foreach ($responses as [$status, $payload]) {
  if ($status === 200) check($payload === ['ok' => true, 'data' => null], 'Private signup data returned');
}
$count = (int) $db->query("SELECT COUNT(*) FROM login_attempts WHERE kind = 'register'")->fetchColumn();
for ($i = $count; $i < 10; ++$i) $other->signupCode("network-$i@example.test");
(new TestBrowser())->request('POST', '/auth/register-code', ['email' => 'network-final@example.test'], 429);
echo "PASS parallel signup sends share a cooldown and requests across sessions share a network limit\n";
