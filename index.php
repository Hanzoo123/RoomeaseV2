<?php
// Serves the built RoomEase website on WAMP, from whatever folder it is in under
// C:\wamp64\www (e.g. http://localhost/RoomeaseV2/ or http://localhost/RoomeaseV2-main/).
// .htaccess sends every page address here; the built files are in dist/ (npm run build).

// The folder's address, e.g. "/RoomeaseV2-main/".
$base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/') . '/';
ini_set('display_errors', '0');
require __DIR__ . '/backend/lib/status-page.php';
set_exception_handler(function (Throwable $error) use ($base) {
  error_log('RoomEase website: ' . $error);
  render_status_page(500, $base);
});
require_once __DIR__ . '/backend/lib/runtime.php';
setup_error_handling(false);
if (env_value('ROOMEASE_MAINTENANCE') === '1') render_status_page(503, $base);

$html = is_readable(__DIR__ . '/dist/index.html') ? file_get_contents(__DIR__ . '/dist/index.html') : false;
if ($html === false || trim($html) === '') render_status_page(500, $base);

// Match the React routes even when installed in a subfolder. Resource existence
// (e.g. a particular listing) still belongs to the API.
$requestPath = rtrim(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '', '/');
$path = '/' . substr($requestPath, strlen($base));
$patterns = json_decode(file_get_contents(__DIR__ . '/page-routes.json'), true, 512, JSON_THROW_ON_ERROR);
if (in_array($path, ['/403', '/404', '/500', '/503'], true)) {
  $status = (int) substr($path, 1);
} elseif (!preg_match('~^(?:' . implode('|', $patterns) . ')$~iD', $path)) {
  $status = 404;
} else {
  $status = 200;
  if (preg_match('~^/(boarder|landlord)(?:/|$)~i', $path, $dashboard)) {
    $role = dashboard_session_role();
    if ($role !== null && $role !== strtolower($dashboard[1])) $status = 403;
  }
}
http_response_code($status);
if ($status === 503) header('Retry-After: 300');
if ($status !== 200) header('X-Robots-Tag: noindex');

// The build uses relative paths ("./assets/…"). Make them absolute for this folder so they
// also load on deeper pages such as /rooms/sunrise, and tell the app where it lives.
$safeBase = htmlspecialchars($base, ENT_QUOTES);
$html = str_replace(
  ['="./', '<meta name="roomease-base" content="/" />'],
  ['="' . $safeBase, '<meta name="roomease-base" content="' . $safeBase . '" />'],
  $html
);

// Start fetching public room data and the browse banner before the app renders.
$browsePath = $base . 'rooms';
if ($status === 200 && ($requestPath === $browsePath || str_starts_with($requestPath, $browsePath . '/'))) {
  $preloads = '<link rel="preload" as="fetch" href="' . $safeBase . 'backend/api/listings/catalog" crossorigin>';
  if ($requestPath === $browsePath) {
    $preloads .= "\n" . '<link rel="preload" as="image" href="' . $safeBase . 'images/room-types/private-room.webp" fetchpriority="high">';
  }
  $html = str_replace('<head>', "<head>\n$preloads", $html);
}

header('Content-Type: text/html; charset=utf-8');
// The page changes with every build; the files in dist/assets have the build in their names.
header($status === 200 ? 'Cache-Control: private, no-cache' : 'Cache-Control: no-store');
echo $html;

// Only inspect an existing API session. Leave sign-in, remember-me restoration,
// invalidation and data authorization to the API.
function dashboard_session_role(): ?string
{
  if (empty($_COOKIE['ROOMEASE_API'])) return null;
  session_name('ROOMEASE_API');
  session_set_cookie_params(['path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => roomease_is_https()]);
  if (!session_start(['read_and_close' => true, 'cache_limiter' => '']) || empty($_SESSION['user_id'])) return null;
  require_once __DIR__ . '/backend/api/lib/auth.php';
  require __DIR__ . '/backend/config/database.php';
  require_safe_database($username, $password);
  $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
  $query = $pdo->prepare('SELECT * FROM users WHERE user_id = ?');
  $query->execute([$_SESSION['user_id']]);
  $account = $query->fetch(PDO::FETCH_ASSOC);
  if (!account_can_sign_in($account) || !hash_equals(password_fingerprint($account), (string) ($_SESSION['password'] ?? ''))) return null;
  return $account['role'];
}
