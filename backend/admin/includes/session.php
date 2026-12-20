<?php
// Read the credential and the revocation token in one snapshot. A token change
// survives a demotion followed by promotion, or deactivation followed by activation.
const ADMIN_SELECT = "SELECT u.*, s.setting_value AS admin_token
  FROM users u LEFT JOIN site_settings s ON s.setting_key = CONCAT('admin_token_', u.user_id)";

function admin_account(PDO $pdo)
{
  $query = $pdo->prepare(ADMIN_SELECT . ' WHERE u.user_id = ?');
  $query->execute([current_admin_id()]);
  return $query->fetch();
}

function admin_version(array $user): string
{
  return hash('sha256', serialize([
    (int) $user['user_id'], $user['username'], $user['email'], $user['password_hash'],
    $user['role'], (bool) $user['is_active'], (bool) $user['must_change_password'], $user['admin_token'],
  ]));
}

function revoke_admin_sessions(PDO $pdo, int $id): void
{
  $pdo->prepare('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)
    ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)')
    ->execute(['admin_token_' . $id, bin2hex(random_bytes(32))]);
}

function start_admin_session(array $user): void
{
  if (!session_regenerate_id(true)) throw new RuntimeException('Could not rotate the admin session.');
  $_SESSION = [
    'user_id' => (int) $user['user_id'],
    'username' => $user['username'] ?? $user['email'],
    'role' => $user['role'],
    'firstname' => $user['first_name'],
    'lastname' => $user['last_name'],
    'must_change_password' => (bool) $user['must_change_password'],
    'admin_version' => admin_version($user),
    'last_seen' => time(),
  ];
}

function end_admin_session(): void
{
  $_SESSION = [];
  session_destroy();
  $cookie = session_get_cookie_params();
  setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $cookie['path'],
    'secure' => $cookie['secure'], 'httponly' => true, 'samesite' => 'Lax']);
}

function admin_session_matches($user): bool
{
  return $user && (int) $user['is_active'] === 1 && !$user['deleted_at']
    && in_array($user['role'], ADMIN_ROLES, true) && !production_demo_account($user)
    && hash_equals(admin_version($user), $_SESSION['admin_version'] ?? '');
}

function admin_access_denied(int $status, string $message): void
{
  http_response_code($status);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode(['ok' => false, 'error' => $message]);
  exit;
}

function require_admin_session(PDO $pdo, string $route): array
{
  $limit = max(5, (int) env_value('ROOMEASE_ADMIN_IDLE_MINUTES', 30)) * 60;
  $expired = current_admin_id() && time() - ($_SESSION['last_seen'] ?? 0) >= $limit;
  $user = current_admin_id() && !$expired ? admin_account($pdo) : null;
  if (!admin_session_matches($user)) {
    end_admin_session();
    if (defined('ADMIN_JSON_RESPONSE')) admin_access_denied(401, 'Please sign in again.');
    header('Location: index.php' . ($expired ? '?timeout=1' : ''));
    exit;
  }

  $_SESSION['role'] = $user['role'];
  $_SESSION['must_change_password'] = (bool) $user['must_change_password'];
  if ($user['must_change_password'] && $route !== 'logout') {
    $passwordForm = $route === 'dashboard' && ($_GET['page'] ?? '') === 'profile'
      && ($_SERVER['REQUEST_METHOD'] === 'GET'
        || ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['form'] ?? '') === 'password'));
    if (!$passwordForm) {
      if (defined('ADMIN_JSON_RESPONSE')) admin_access_denied(403, 'Choose a new password first.');
      go('profile');
    }
  }
  $_SESSION['last_seen'] = time();
  return $user;
}
