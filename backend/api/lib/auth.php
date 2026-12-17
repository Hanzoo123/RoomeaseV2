<?php
// Who is signed in: a PHP session, plus an optional "Remember me" cookie that signs the
// person back in after the session ends. Admin roles use the admin panel, not this API.

const API_ROLES = ['boarder', 'landlord'];
const REMEMBER_COOKIE = 'ROOMEASE_REMEMBER';
const REMEMBER_DAYS = 30;

// Public reads don't need a session. Requests that check an account or change data
// use their own cookie so they never mix with the admin panel (ROOMEASE_ADMIN).
function start_api_session()
{
  if (session_status() === PHP_SESSION_ACTIVE) return;
  session_name('ROOMEASE_API');
  session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'httponly' => true,
    'samesite' => 'Lax',
    'secure' => is_https(),
  ]);
  session_start();
}

function is_https()
{
  return !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
}

// ---------- CSRF: the React app sends this token back in an X-CSRF-Token header ----------

function csrf_token()
{
  start_api_session();
  if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
  }
  return $_SESSION['csrf_token'];
}

function require_csrf()
{
  $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
  if (!is_string($sent) || !hash_equals(csrf_token(), $sent)) {
    fail(403, 'Your session expired. Please try again.', null, 'csrf');
  }
}

// ---------- The signed-in account ----------

function load_account($userId)
{
  $stmt = db()->prepare('SELECT * FROM users WHERE user_id = ?');
  $stmt->execute([$userId]);
  return $stmt->fetch() ?: null;
}

function account_can_sign_in($account)
{
  return $account && $account['is_active'] && !$account['deleted_at']
    && in_array($account['role'], API_ROLES, true) && !production_demo_account($account);
}

// Why the person was just signed out, if they were ('deactivated'), for GET /auth/me.
$signed_out_reason = null;

// The signed-in account (a users row), or null. Checked against the database on every
// request, so an account an admin deactivates is signed out at once.
function current_user()
{
  static $resolved = false, $user = null;
  global $signed_out_reason;
  if ($resolved) return $user;
  $resolved = true;
  start_api_session();

  if (!empty($_SESSION['user_id'])) {
    $account = load_account($_SESSION['user_id']);
    // A password change or reset elsewhere ends this session too.
    $samePassword = $account && hash_equals(password_fingerprint($account), (string) ($_SESSION['password'] ?? ''));
    if (account_can_sign_in($account) && $samePassword) return $user = $account;
    $signed_out_reason = $account && !$account['is_active'] ? 'deactivated' : 'signed_out';
    $staleId = $_SESSION['user_id'];
    forget_session();
    // A password change already revoked the old devices. A stale session must
    // not revoke devices authenticated since that change.
    forget_remember_cookie(true, $samePassword ? $staleId : null);
    return $user = null;
  }

  // No session: try the "Remember me" cookie.
  $account = account_from_remember_cookie();
  if ($account) {
    start_signed_in_session($account);
    return $user = $account;
  }
  return null;
}

function require_user($roles = API_ROLES)
{
  $user = current_user();
  if (!$user) fail(401, 'Please sign in first.');
  if (!in_array($user['role'], (array) $roles, true)) fail(403, 'Your account can’t do that.');
  return $user;
}

function start_signed_in_session($account)
{
  // A new session id on sign-in, so an old one can't be reused.
  session_regenerate_id(true);
  $_SESSION['user_id'] = (int) $account['user_id'];
  $_SESSION['password'] = password_fingerprint($account);
  unset($_SESSION['csrf_token'], $_SESSION['email_change']);
  db()->prepare('UPDATE users SET last_login_at = NOW() WHERE user_id = ?')->execute([$account['user_id']]);
}

// Changes whenever the password does, without keeping the hash itself in the session.
function password_fingerprint($account)
{
  return hash_hmac('sha256', $account['password_hash'], 'roomease-session');
}

function invalidate_password_resets($userId)
{
  db()->prepare('UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL')->execute([$userId]);
}

function forget_session()
{
  $_SESSION = [];
  session_regenerate_id(true);
}

// ---------- "Remember me": selector + validator; only a hash of the validator is stored ----------

function issue_remember_cookie($account)
{
  $selector = bin2hex(random_bytes(12));
  $validator = bin2hex(random_bytes(32));
  // A credential change concurrent with login must not mint a fresh device token.
  $insert = db()->prepare('INSERT INTO remember_tokens (user_id, selector, validator_hash, expires_at)
    SELECT user_id, ?, ?, NOW() + INTERVAL ' . REMEMBER_DAYS . ' DAY FROM users
    WHERE user_id = ? AND password_hash = ? AND is_active = 1 AND deleted_at IS NULL');
  $insert->execute([$selector, hash('sha256', $validator), $account['user_id'], $account['password_hash']]);
  if ($insert->rowCount() === 1) set_remember_cookie($selector, $validator);
}

function set_remember_cookie($selector, $validator)
{
  setcookie(REMEMBER_COOKIE, "$selector:$validator", [
    'expires' => time() + REMEMBER_DAYS * 86400,
    'path' => '/',
    'httponly' => true,
    'samesite' => 'Lax',
    'secure' => is_https(),
  ]);
}

function forget_remember_cookie($deleteToken = true, $userId = null)
{
  $cookie = $_COOKIE[REMEMBER_COOKIE] ?? '';
  if ($deleteToken && is_string($cookie) && strpos($cookie, ':') !== false) {
    db()->prepare('DELETE FROM remember_tokens WHERE selector = ?')->execute([explode(':', $cookie, 2)[0]]);
  }
  if ($userId) {
    db()->prepare('DELETE FROM remember_tokens WHERE user_id = ?')->execute([$userId]);
  }
  if ($cookie !== '') {
    setcookie(REMEMBER_COOKIE, '', ['expires' => time() - 3600, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => is_https()]);
  }
}

// Each token works once: signing in with it replaces it with a new one.
function account_from_remember_cookie()
{
  $cookie = $_COOKIE[REMEMBER_COOKIE] ?? '';
  if (!is_string($cookie) || !preg_match('/^([a-f0-9]{24}):([a-f0-9]{64})$/', $cookie, $parts)) return null;
  [, $selector, $validator] = $parts;

  $stmt = db()->prepare('SELECT * FROM remember_tokens WHERE selector = ? AND expires_at > NOW()');
  $stmt->execute([$selector]);
  $token = $stmt->fetch();
  if (!$token || !hash_equals($token['validator_hash'], hash('sha256', $validator))) {
    // A known selector with the wrong validator may be a stolen cookie: drop all of that person's tokens.
    if ($token) forget_remember_cookie(true, $token['user_id']);
    return null;
  }

  $account = load_account($token['user_id']);
  if (!account_can_sign_in($account)) {
    forget_remember_cookie(false);
    return null;
  }
  // Change both halves on the existing row. Only its current owner can win
  // this compare-and-swap, and a revoked row can never be recreated here.
  $nextSelector = bin2hex(random_bytes(12));
  $nextValidator = bin2hex(random_bytes(32));
  $rotate = db()->prepare('UPDATE remember_tokens SET selector = ?, validator_hash = ?, expires_at = NOW() + INTERVAL ' . REMEMBER_DAYS . ' DAY
    WHERE token_id = ? AND selector = ? AND validator_hash = ? AND expires_at > NOW()');
  $rotate->execute([$nextSelector, hash('sha256', $nextValidator), $token['token_id'], $selector, $token['validator_hash']]);
  if ($rotate->rowCount() !== 1) return null;
  set_remember_cookie($nextSelector, $nextValidator);
  return $account;
}

// ---------- What the React app sees ----------

function public_user($account)
{
  return [
    'id' => (int) $account['user_id'],
    'role' => $account['role'],
    'name' => trim($account['first_name'] . ' ' . $account['last_name']),
    'firstName' => $account['first_name'],
    'lastName' => $account['last_name'],
    'email' => $account['email'],
    'phone' => $account['phone_number'] ?? '',
    // Relative to backend/, e.g. "uploads/avatars/ab12….jpg".
    'avatarPath' => $account['avatar_path'],
    // Signs in with Google (its password, if any, was set with "Forgot password").
    'google' => !empty($account['google_id']),
    // Account notification and appearance preferences
    'preferences' => preferences_for_app(user_preferences(db(), $account['user_id'])) + user_appearance(db(), $account['user_id']),
    'createdAt' => date(DATE_ATOM, strtotime($account['created_at'])),
  ];
}
