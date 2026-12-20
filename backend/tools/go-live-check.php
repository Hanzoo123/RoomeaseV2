<?php
// Checks that RoomEase is ready for other people to use, and says how to fix what isn't.
// From the project folder:
//
//   php backend/tools/go-live-check.php
//
// Exits with 1 while something must be fixed (warnings alone don't count).
require __DIR__ . '/lib.php';
require_once __DIR__ . '/../lib/mailer.php';

$results = [];
$check = function ($level, $label, $fix = null) use (&$results) {
  $results[] = [$level, $label, $fix];
};
$root = realpath(__DIR__ . '/../..');

// Settings
(is_file(ENV_FILE) || getenv('ROOMEASE_ENV'))
  ? $check('OK', 'Runtime settings supplied')
  : $check('FIX', 'There is no .env file', 'Copy .env.example to .env in the project folder.');
is_production()
  ? $check('OK', 'Production mode: PHP errors are never shown on a page')
  : $check('FIX', 'Not in production mode: PHP errors can show file paths and database details', 'Add ROOMEASE_ENV=production to .env.');
mail_enabled()
  ? $check('OK', 'Email is set up (' . mail_config()['username'] . '). Test it: php backend/tools/send-test-email.php you@example.com')
  : $check('FIX', 'Signup and password recovery need email delivery', 'Set ROOMEASE_MAIL_USERNAME and ROOMEASE_MAIL_PASSWORD in .env (README.md, "Email").');

(env_value('ROOMEASE_GOOGLE_CLIENT_ID') !== '' && env_value('ROOMEASE_GOOGLE_CLIENT_SECRET') !== '')
  ? $check('OK', 'Continue with Google is set up (its redirect URI must be listed in the Google Cloud console)')
  : $check('OK', 'Continue with Google is off (optional: README.md, "Continue with Google")');

// Check the resolved settings, without printing credentials or connecting as root.
require __DIR__ . '/../config/database.php';
try {
  require_safe_database($username, $password);
} catch (RuntimeException $error) {
  stop($error->getMessage());
}
if (production_site_url() === null) {
  $check('FIX', 'No canonical HTTPS site address', 'Set ROOMEASE_SITE_URL to the HTTPS address including the application folder.');
}
foreach (['settings' => ENV_FILE, 'logs' => LOGS_DIR, 'backups' => BACKUPS_DIR] as $purpose => $path) {
  $target = realpath($path) ?: realpath(dirname($path));
  if (!$target || $target === $root || str_starts_with($target, $root . DIRECTORY_SEPARATOR)) {
    $check('WARN', "Review private storage for $purpose", 'Prefer paths outside the document root. Check server deny rules on shared hosting.');
  }
}

// Accounts
$pdo = tool_db();
$demoCount = 0;
$own = [];
foreach ($pdo->query('SELECT * FROM users') as $account) {
  if (is_demo_account($account)) {
    $demoCount++;
  } elseif ($account['role'] === 'super_admin' && $account['is_active'] && !$account['deleted_at']) {
    $own[] = ['username' => $account['username'], 'must_change_password' => $account['must_change_password']];
  }
}
if (!$demoCount) $check('OK', 'No demo accounts');
else $check('FIX', "$demoCount demo accounts remain", 'Preview with php backend/tools/remove-demo-data.php, then run it with --yes to remove the demo records.');
if (!$own) $check('FIX', 'No super admin of your own', 'php backend/tools/create-super-admin.php');
elseif (array_filter($own, function ($admin) {
  return $admin['must_change_password'];
})) $check('WARN', 'A super admin still has the one-time password', 'Sign in to the admin panel once and choose your own password.');
else $check('OK', 'Your own super admin: ' . implode(', ', array_column($own, 'username')));

// Files and folders
foreach (['backend/uploads' => 'photos', 'logs' => 'logs'] as $dir => $what) {
  $target = $what === 'logs' ? logs_dir() : "$root/$dir";
  if (!is_dir($target)) @mkdir($target, 0775, true);
  is_writable($target)
    ? $check('OK', "$dir can be written ($what)")
    : $check('FIX', "PHP can't write to $dir ($what)", "Let the web server's user write to $dir.");
}
is_file("$root/dist/index.html")
  ? $check('OK', 'The website is built (dist/)')
  : $check('FIX', 'The website isn\'t built: dist/index.html is missing', 'npm run build');
$backup = latest_backup();
if (!$backup) $check('WARN', 'No database backup yet', 'php backend/tools/backup-database.php (and schedule it daily: README.md, "Going live").');
elseif (filemtime($backup) < time() - 7 * 86400) $check('WARN', 'The newest backup is ' . floor((time() - filemtime($backup)) / 86400) . ' days old', 'php backend/tools/backup-database.php');
else $check('OK', 'Newest backup: ' . basename($backup) . ' (' . file_size($backup) . ')');

// PHP
foreach (['pdo_mysql' => 'the database', 'gd' => 'photos', 'fileinfo' => 'checking photos', 'mbstring' => 'text', 'openssl' => 'email'] as $extension => $why) {
  extension_loaded($extension)
    ? $check('OK', "PHP extension $extension ($why)")
    : $check('FIX', "PHP extension $extension is off ($why)", "WAMP: left-click the tray icon > PHP > PHP extensions > $extension.");
}
extension_loaded('zip')
  ? $check('OK', 'PHP extension zip (photos in backups)')
  : $check('WARN', 'PHP extension zip is off: backups won\'t include the photos', 'WAMP: PHP > PHP extensions > zip, or copy backend/uploads yourself.');

$labels = ['OK' => '  ok ', 'WARN' => ' warn', 'FIX' => '  FIX'];
say('RoomEase go-live check (' . database_name() . ')');
say();
foreach ($results as [$level, $label, $fix]) {
  say("{$labels[$level]}  $label");
  if ($fix && $level !== 'OK') say("        -> $fix");
}
$toFix = count(array_filter($results, function ($result) {
  return $result[0] === 'FIX';
}));
say();
say($toFix ? "$toFix " . ($toFix === 1 ? 'thing' : 'things') . ' to fix before going live.' : 'Ready to go live.');
say('Before opening access, verify HTTPS and Secure session cookies at the public entry point.');
exit($toFix ? 1 : 0);
