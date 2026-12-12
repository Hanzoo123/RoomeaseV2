<?php
// CLI regression for the disposable storage mounted by run-account-security.sh.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/../backend/api/routes/me.php';
require __DIR__ . '/../backend/api/lib/images.php';

function db() { global $pdo; return $pdo; }
function fail($status, $message) { throw new RuntimeException($message, $status); }
function check($condition, $message) { if (!$condition) throw new RuntimeException($message); }
function photo()
{
  $path = 'uploads/avatars/' . bin2hex(random_bytes(16)) . '.jpg';
  check(file_put_contents(UPLOADS_DIR . '/avatars/' . basename($path), 'fixture') !== false, 'Could not create fixture');
  return $path;
}
function exists_on_disk($path) { return is_file(UPLOADS_DIR . '/avatars/' . basename($path)); }

$pdo = new PDO('mysql:host=127.0.0.1;dbname=roomease', 'root', '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$pdo->exec('CREATE TEMPORARY TABLE users (user_id INT PRIMARY KEY, avatar_path VARCHAR(255), updated_by INT, writable INT, CHECK (writable = 1 OR updated_by IS NULL))');
if (!is_dir(UPLOADS_DIR . '/avatars')) mkdir(UPLOADS_DIR . '/avatars');
$old = photo();
$user = ['user_id' => 1, 'avatar_path' => $old];
$pdo->prepare('INSERT INTO users VALUES (1, ?, NULL, 0)')->execute([$old]);
foreach ([photo(), null] as $replacement) {
  try {
    replace_avatar_path($user, $replacement);
    throw new RuntimeException('Expected a database constraint failure');
  } catch (PDOException $error) {
    check($error->getCode() === '23000', 'Unexpected database failure');
  }
  check(db()->query('SELECT avatar_path FROM users')->fetchColumn() === $old && exists_on_disk($old), 'Lost original avatar');
  check($replacement === null || !exists_on_disk($replacement), 'Kept an unreferenced upload');
}
$pdo->exec('UPDATE users SET writable = 1');
$new = photo();
replace_avatar_path($user, $new);
check(!exists_on_disk($old) && exists_on_disk($new), 'Replacement cleanup failed');
foreach ([photo(), null] as $stale) {
  try {
    replace_avatar_path($user, $stale);
    throw new RuntimeException('Expected a stale avatar conflict');
  } catch (RuntimeException $error) {
    check($error->getCode() === 409, 'Expected a conflict');
  }
  check($stale === null || !exists_on_disk($stale), 'Stale upload was kept');
  check(db()->query('SELECT avatar_path FROM users')->fetchColumn() === $new && exists_on_disk($new), 'Concurrent update lost');
}
$user['avatar_path'] = $new;
replace_avatar_path($user, null);
check(!exists_on_disk($new) && db()->query('SELECT avatar_path FROM users')->fetchColumn() === null, 'Removal failed');
echo "PASS avatar replacement and removal preserve files on write failures and stale edits\n";
