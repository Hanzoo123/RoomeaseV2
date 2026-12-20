<?php
// Run inside the isolated run-account-security.sh container, with an empty /app/dist tmpfs.
require_once __DIR__ . '/api-fixture.php';

function check_page($path, $status, $browser = null)
{
  $handle = $browser ? $browser->prepare('GET', '/auth/me') : curl_init();
  curl_setopt_array($handle, [
    CURLOPT_URL => 'http://127.0.0.1:9080' . $path,
    CURLOPT_RETURNTRANSFER => true, CURLOPT_HEADER => true, CURLOPT_PROXY => '', CURLOPT_TIMEOUT => 10,
  ]);
  $response = curl_exec($handle);
  curl_setopt($handle, CURLOPT_HEADER, false);
  $actual = curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
  check($actual === $status, "$path expected $status, got $actual");
  [$headers, $body] = explode("\r\n\r\n", $response, 2);
  check(str_contains($headers, "frame-ancestors 'self'") && str_contains($headers, 'X-Content-Type-Options: nosniff')
    && str_contains($headers, 'Permissions-Policy: camera=()'), 'Missing response hardening');
  if ($status === 503) check(str_contains($headers, 'Retry-After: 300'), "$path missing Retry-After");
  if ($status >= 400) check(str_contains($headers, 'no-store'), "$path error must not be cached");
  check(!str_contains($headers, 'Set-Cookie:'), "$path changed a session cookie");
  return $body;
}

$missing = check_page('/', 500);
check(str_contains($missing, 'RoomEase') && !str_contains($missing, '/assets/'), 'Missing build must work without assets');
$shell = fopen('/app/dist/index.html', 'x');
fwrite($shell, '<head><meta name="roomease-base" content="/" /></head><script src="./assets/test.js"></script>');
fclose($shell);
foreach (['/', '/index.php', '/rooms/foo/2?from=home', '/boarder/messages/8', '/landlord/listings/3/rooms/2', '/admin/'] as $path) {
  check(str_contains(check_page($path, 200), '/assets/test.js'), "Missing app shell for $path");
}
foreach (['/unknown', '/bad/path', '/boarder/unknown', '/landlord/listings/3/wrong', '/rooms/a/b/c'] as $path) check_page($path, 404);
foreach ([403, 404, 500, 503] as $status) {
  $body = check_page("/sub/$status/", $status);
  check(str_contains($body, 'content="/sub/"') && str_contains($body, 'src="/sub/assets/test.js"'), "Nested $status lost its app base");
}
check(str_contains(check_page('/sub/rooms/', 200), '/sub/backend/api/listings/catalog'), 'Browse preload lost its base');
check(str_contains(check_page('/sub/unknown', 404), 'src="/sub/assets/test.js"'), 'Deep link lost its bundle');
echo "PASS missing build, known pages, 404 and explicit status shells at root and subfolder\n";

$maintenance = check_page('/sub/rooms?fixtureMaintenance=1', 503);
check(str_contains($maintenance, 'RoomEase') && !str_contains($maintenance, '/assets/'), 'Maintenance loaded the bundle');
$payload = json_decode(check_page('/backend/api/auth/me?fixtureMaintenance=1', 503), true, 512, JSON_THROW_ON_ERROR);
check($payload['ok'] === false && $payload['code'] === 'maintenance', 'Expected API maintenance response');
echo "PASS HTML and JSON maintenance responses with Retry-After\n";

foreach (['boarder' => 'landlord', 'landlord' => 'boarder'] as $role => $other) {
  $browser = new TestBrowser();
  $browser->register(['role' => $role, 'email' => "status-$role@example.test", 'name' => 'Status Fixture',
    'phone' => '09171234567', 'password' => 'Fixture#' . bin2hex(random_bytes(10)) . '2']);
  $browser->request('GET', '/missing-endpoint', null, 404);
  $browser->request('GET', '/auth/login', null, 405);
  if ($role === 'boarder') {
    $browser->request('GET', '/landlord/listings', null, 403);
  } else {
    $handle = $browser->prepare('DELETE', '/landlord/listings/999999');
    $missingListing = json_decode(curl_exec($handle), true, 512, JSON_THROW_ON_ERROR);
    check(curl_getinfo($handle, CURLINFO_RESPONSE_CODE) === 404 && $missingListing['code'] === 'listing_missing',
      'A deleted listing needs a distinct response from a missing route');
  }
  check_page("/$role", 200, $browser);
  check_page("/sub/$other/messages", 403, $browser);
  $failure = check_page("/$role?fixtureOffline=1", 500, $browser);
  check(str_contains($failure, 'RoomEase') && !str_contains($failure, 'missing_fixture_database') && !str_contains($failure, '/assets/'),
    'Unexpected PHP failures must return a standalone page without exposing details');
  check($browser->request('GET', '/auth/me')['user']['role'] === $role, 'Wrong-role page changed the signed-in account');
}
echo "PASS wrong-role requests return 403 without altering the signed-in account\n";
