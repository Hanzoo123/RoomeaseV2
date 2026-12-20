<?php
// Run via tests/admin-security.sh, only in the disposable MariaDB and PHP fixture.
if (PHP_SAPI !== 'cli' || getenv('ROOMEASE_DB_USER') !== 'admin_fixture') exit(1);
require_once __DIR__ . '/api-fixture.php';
require_once __DIR__ . '/../backend/lib/validation.php';

const PROFILE = 'dashboard.php?page=profile';
const HOME = 'dashboard.php?page=dashboard';
const LOOKUP = 'check_existence.php';
const PREFS = 'preferences.php';
const SAVED = ['action' => 'save', 'theme' => 'dark'];
const LOOK_FOR = ['field' => 'username', 'value' => 'alpha'];

final class AdminBrowser
{
  private $handle;
  private $csrf = '';

  public function __construct(string $username, string $password)
  {
    $this->handle = curl_init();
    curl_setopt_array($this->handle, [
      CURLOPT_RETURNTRANSFER => true, CURLOPT_COOKIEFILE => '', CURLOPT_HEADER => true,
      CURLOPT_PROXY => '', CURLOPT_TIMEOUT => 20,
    ]);
    $this->request('index.php');
    $this->request('index.php', ['login_id' => $username, 'password' => $password], 302, HOME);
    $this->request(PROFILE);
  }

  public function prepare($path, $fields)
  {
    curl_setopt($this->handle, CURLOPT_URL, "http://127.0.0.1:9080/$path");
    if ($fields === null) {
      curl_setopt($this->handle, CURLOPT_HTTPGET, true);
    } else {
      curl_setopt($this->handle, CURLOPT_POSTFIELDS, http_build_query($fields + ['csrf_token' => $this->csrf]));
    }
    return $this->handle;
  }

  public function request($path, $fields = null, $expected = 200, $redirect = null)
  {
    $raw = curl_exec($this->prepare($path, $fields));
    $actual = curl_getinfo($this->handle, CURLINFO_RESPONSE_CODE);
    check($actual === $expected, "$path expected $expected, received $actual");
    [$headers, $body] = explode("\r\n\r\n", $raw, 2);
    if ($redirect) check(str_contains($headers, "Location: $redirect"), "Unexpected redirect for $path");
    if ($actual === 200 && preg_match('/name="csrf_token" value="([^"]+)"/', $body, $match)) $this->csrf = $match[1];
    if ($path === LOOKUP || $path === PREFS) return json_decode($body, true, 512, JSON_THROW_ON_ERROR);
    return $body;
  }

  // Age the isolated worker's session file without a clock override in the app.
  public function expire()
  {
    foreach (curl_getinfo($this->handle, CURLINFO_COOKIELIST) as $line) {
      $parts = explode("\t", $line);
      if ($parts[5] !== 'ROOMEASE_ADMIN') continue;
      $path = sys_get_temp_dir() . '/sess_' . $parts[6];
      $data = preg_replace('/last_seen\|i:\d+;/', 'last_seen|i:1;', file_get_contents($path), -1, $count);
      check($count === 1 && file_put_contents($path, $data) !== false, 'Could not age admin session');
      return;
    }
    throw new RuntimeException('Missing admin session cookie');
  }
}

function editAdmin($id)
{
  return "dashboard.php?page=update_user&id=$id";
}

function changePassword($current, $next)
{
  return ['form' => 'password', 'current_password' => $current, 'new_password' => $next, 'confirm_password' => $next];
}

$db = new PDO('mysql:host=127.0.0.1;dbname=roomease;charset=utf8mb4', 'admin_fixture', getenv('ROOMEASE_DB_PASS'));
$pass = 'Fixture#2' . bin2hex(random_bytes(12));
$next = 'Updated#3' . bin2hex(random_bytes(12));
$temp = 'Temporary#4' . bin2hex(random_bytes(12));
foreach (['alpha' => 'super_admin', 'beta' => 'super_admin', 'visitor' => 'boarder', 'owner' => 'landlord'] as $name => $role) {
  $db->prepare("INSERT INTO users (username, email, password_hash, first_name, last_name, role) VALUES (?, ?, ?, ?, 'Test', ?)")
    ->execute([$name, "$name@example.test", password_hash($pass, PASSWORD_BCRYPT), $name, $role]);
  $ids[$name] = (int) $db->lastInsertId();
}
$db->exec("INSERT INTO contact_messages (name, email, topic, message) VALUES ('Tester', 'mail@example.test', 'Private topic', 'Hello')");
$message = $db->lastInsertId();
$inbox = 'dashboard.php?page=inbox&view=' . $message;
$read = ['inbox_action' => 'read', 'id' => $message];

// A byte marker in disposable storage verifies delivery without a real user's photo.
$db->prepare("INSERT INTO boarding_houses (landlord_id, name, address) VALUES (?, 'Pending', 'Test address')")
  ->execute([$ids['owner']]);
$house = $db->lastInsertId();
$file = bin2hex(random_bytes(16)) . '.jpg';
$db->prepare('INSERT INTO images (boarding_house_id, image_path) VALUES (?, ?)')->execute([$db->lastInsertId(), 'uploads/listings/' . $file]);
mkdir('/app/backend/uploads/listings');
$marker = bin2hex(random_bytes(12));
file_put_contents('/app/backend/uploads/listings/' . $file, $marker);
$photo = 'listing-photo.php?file=' . $file;

$a = new AdminBrowser('alpha', $pass);
check($a->request($photo) === $marker, 'Reviewer could not see the pending listing photo');
$queue = 'dashboard.php?page=listings';
$review = $a->request($queue);
check(str_contains($review, 'name="review_version" value="initial"'), 'Missing review version');
$approve = ['listing_action' => 'approve', 'id' => $house, 'return' => $queue];
$db->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, 'changed')")->execute(['review_version_' . $house]);
$a->request($queue, $approve + ['review_version' => 'initial'], 302);
check($db->query('SELECT moderation_status FROM boarding_houses')->fetchColumn() === 'pending', 'Stale review approved');
$a->request($queue, $approve + ['review_version' => 'changed'], 302);
check($db->query('SELECT moderation_status FROM boarding_houses')->fetchColumn() === 'approved', 'Fresh review failed');
echo "PASS listing approvals apply only to the revision reviewed\n";
check($a->request(LOOKUP, LOOK_FOR)['exists'], 'Super admin lookup failed');
check($a->request(PREFS, SAVED)['ok'], 'Preferences failed');
check(str_contains($a->request($inbox), 'value="read"'), 'Missing acknowledgement');
$a->request($inbox, $read + ['csrf_token' => 'wrong'], 302, $inbox);
check(!$db->query('SELECT is_read FROM contact_messages')->fetchColumn(), 'GET or invalid token marked the message read');
$a->request($inbox, $read, 302, $inbox);
check($db->query('SELECT is_read FROM contact_messages')->fetchColumn(), 'Acknowledgement failed');
check(str_contains($a->request($inbox), 'value="unread"'), 'Missing mark unread action');
echo "PASS inbox GET, invalid CSRF and explicit read acknowledgement\n";

foreach ([HOME, PREFS, LOOKUP, $photo] as $path) {
  $old = new AdminBrowser('alpha', $pass);
  $old->expire();
  if ($path === HOME) $old->request(HOME, null, 302, 'index.php?timeout=1');
  elseif ($path === $photo) $old->request($path, null, 401);
  else $old->request($path, $path === PREFS ? SAVED : LOOK_FOR, 401);
}
echo "PASS idle timeout on dashboard, preferences, account lookup and protected photos\n";

$other = new AdminBrowser('alpha@example.test', $pass);
$self = ['role' => 'super_admin', 'status' => 'active', 'password' => $next];
$a->request(editAdmin($ids['alpha']), $self, 302, PROFILE);
$a->request(PROFILE, changePassword('incorrect', $next));
$other->request(HOME);
$a->request(PROFILE, changePassword($pass, $next), 302, PROFILE);
$a->request(PROFILE);
$other->request(HOME, null, 302, 'index.php');
$other = new AdminBrowser('alpha', $next);
$details = ['form' => 'details', 'email' => 'new@example.test', 'firstname' => 'Alpha', 'lastname' => 'Test'];
$a->request(PROFILE, $details);
$other->request(HOME);
$a->request(PROFILE, $details + ['current_password' => $next], 302, PROFILE);
$a->request(PROFILE);
$other->request(PREFS, SAVED, 401);
echo "PASS self-service requires current password and revokes other sessions on password or email change\n";

$create = ['username' => 'gamma', 'email' => 'gamma@example.test', 'firstname' => 'Gamma', 'lastname' => 'Test',
  'password' => $temp, 'role' => 'administrator', 'status' => 'active'];
$proof = ['current_password' => $next];
$add = 'dashboard.php?page=add_user';
$a->request($add, $create);
check(!$db->query("SELECT COUNT(*) FROM users WHERE username = 'gamma'")->fetchColumn(), 'Created an admin without verification');
$a->request($add, $create + $proof);
$g = new AdminBrowser('gamma', $temp);
$forced = $g->request(PROFILE);
check(str_contains($forced, 'Choose your own password') && !str_contains($forced, 'Private topic')
  && !str_contains($forced, 'name="avatar"') && !str_contains($forced, 'Personal Information'), 'Temporary access showed protected content');
$g->request(HOME, null, 302, PROFILE);
$g->request(PROFILE, $details + ['current_password' => $temp], 302, PROFILE);
$g->request(PREFS, SAVED, 403);
$g->request($photo, null, 403);
$g->request(LOOKUP, LOOK_FOR, 403);
$g->request(PROFILE, changePassword($temp, $next), 302, PROFILE);
$g->request(PROFILE);
$g->request(PREFS, SAVED);
check($g->request($photo) === $marker, 'Admin could not see the pending photo after changing password');
$g->request(LOOKUP, LOOK_FOR, 403);
$g->request($add, null, 403);
echo "PASS admin creation, mandatory password change and ordinary admin permissions\n";

$beta = editAdmin($ids['beta']);
$b = new AdminBrowser('beta', $pass);
$active = ['role' => 'super_admin', 'status' => 'active'];
$inactive = ['status' => 'inactive'] + $active;
$demote = ['role' => 'administrator'] + $active;
$reset = ['password' => $temp] + $active;
foreach ([$reset, $demote, $inactive] as $fields) {
  $a->request($beta, $fields);
  $b->request(LOOKUP, LOOK_FOR);
}
$a->request($beta, $demote + ['current_password' => $pass]); // The target's password does not authorize the actor.
$a->request($beta, $inactive + $proof + ['csrf_token' => 'wrong']);
$b->request(LOOKUP, LOOK_FOR);
$a->request($beta, $demote + $proof, 302, $beta);
$b->request(LOOKUP, LOOK_FOR, 401);
$b = new AdminBrowser('beta', $pass);
$b->request(LOOKUP, LOOK_FOR, 403);
$a->request($beta, $active + $proof, 302, $beta);
$b->request(HOME, null, 302, 'index.php');
$b = new AdminBrowser('beta', $pass);
$a->request($beta, $inactive + $proof, 302, $beta);
$a->request($beta, $active + $proof, 302, $beta);
$b->request(PREFS, SAVED, 401);
$b = new AdminBrowser('beta', $pass);
$a->request($beta, $reset + $proof, 302, $beta);
$b->request(HOME, null, 302, 'index.php');
$b = new AdminBrowser('beta', $temp);
$b->request(LOOKUP, LOOK_FOR, 403);
$b->request(PROFILE, changePassword($temp, $pass), 302, PROFILE);
$b->request(PROFILE);
$b->request(LOOKUP, LOOK_FOR);
echo "PASS reset, role changes and deactivate/reactivate revoke access on all routes\n";

$accounts = 'dashboard.php?page=accounts';
$status = ['account_action' => 'deactivate', 'id' => $ids['visitor'], 'reason' => 'Requested by the account owner.'];
$checkActive = "SELECT is_active FROM users WHERE username = 'visitor'";
$a->request($accounts, $status, 302, $accounts);
check($db->query($checkActive)->fetchColumn(), 'Changed account status without reauthentication');
$a->request($accounts, $status + $proof, 302, $accounts);
check(!$db->query($checkActive)->fetchColumn(), 'Failed to disable boarder');
$a->request($accounts, ['account_action' => 'activate'] + $status + $proof, 302, $accounts);
check($db->query($checkActive)->fetchColumn(), 'Failed to reactivate boarder');
echo "PASS boarder status changes require reauthentication\n";

foreach ([$demote, $inactive, $demote, $inactive] as $change) {
  $a = new AdminBrowser('alpha', $next);
  $b = new AdminBrowser('beta', $pass);
  $handles = [$a->prepare($beta, $change + $proof), $b->prepare(editAdmin($ids['alpha']), $change + ['current_password' => $pass])];
  $multi = curl_multi_init();
  foreach ($handles as $handle) curl_multi_add_handle($multi, $handle);
  do {
    check(curl_multi_exec($multi, $running) === CURLM_OK, 'Parallel request failed');
    if ($running) curl_multi_select($multi);
  } while ($running);
  foreach ($handles as $handle) {
    check(curl_getinfo($handle, CURLINFO_RESPONSE_CODE) === 302, 'Unexpected concurrent change response');
    curl_multi_remove_handle($multi, $handle);
  }
  $count = $db->query("SELECT COUNT(*) FROM users WHERE role = 'super_admin' AND is_active = 1 AND deleted_at IS NULL")->fetchColumn();
  check((int) $count === 1, 'Exactly one active super admin must survive each race');
  $db->exec("UPDATE users SET role = 'super_admin', is_active = 1 WHERE username IN ('alpha', 'beta')");
}
echo "PASS simultaneous demotions and deactivations leave one active super admin\n";

$a = new AdminBrowser('alpha', $next);
$b = new AdminBrowser('beta', $pass);
$db->prepare('UPDATE users SET password_hash = ? WHERE user_id = ?')->execute([hash_account_password($next), $ids['alpha']]);
$db->prepare('UPDATE users SET is_active = 0 WHERE user_id = ?')->execute([$ids['beta']]);
$a->request(LOOKUP, LOOK_FOR, 401);
$b->request(PREFS, SAVED, 401);
echo "PASS guard checks live credentials and status independently of the revocation token\n";

$gammaId = $db->query("SELECT user_id FROM users WHERE username = 'gamma'")->fetchColumn();
$failed = $db->prepare("INSERT INTO login_attempts (kind, identifier, user_id, ip_address)
  VALUES ('admin_reauth', ?, ?, '127.0.0.1')");
for ($i = 0; $i < 5; $i++) $failed->execute([$gammaId, $gammaId]);
check(str_contains($g->request(PROFILE, changePassword($next, $temp)), 'Too many wrong tries'), 'Reauthentication limit failed');
echo "PASS verification limit prevents additional privileged changes\n";

// Simulate attempts already reserved on the public sign-in route.
$g->request('logout.php', ['csrf_token' => 'wrong'], 302, HOME);
$g->request(HOME);
$g->request('logout.php', [], 302, 'index.php');
$g->request('index.php');
$db->exec("INSERT INTO login_attempts (kind, identifier, ip_address) VALUES
  ('login', 'gamma@example.test', '127.0.0.1'), ('login', 'gamma@example.test', '127.0.0.1'),
  ('login', 'gamma@example.test', '127.0.0.1')");
$g->request('index.php', ['login_id' => 'GAMMA', 'password' => $next], 429);
$db->exec("UPDATE login_attempts SET attempted_at = NOW() - INTERVAL 16 MINUTE WHERE kind = 'login'");
$g->request('index.php', ['login_id' => 'gamma', 'password' => $next], 302, HOME);
check(!$db->query("SELECT COUNT(*) FROM login_attempts WHERE identifier = 'gamma@example.test'")->fetchColumn(),
  'Username sign-in did not clear the canonical email limit');
echo "PASS admin login shares the public email limit across username and email aliases\n";
