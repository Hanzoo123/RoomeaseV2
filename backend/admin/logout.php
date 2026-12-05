<?php
// Signing out changes something, so it is a form post with the CSRF token (a link or image
// on another site can't sign an admin out). Anything else just goes back to the dashboard.
require_once 'includes/bootstrap.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !csrf_ok()) {
  header('Location: ' . (isset($_SESSION['user_id']) ? 'dashboard.php?page=dashboard' : 'index.php'));
  exit;
}
if (isset($_SESSION['user_id'])) {
  audit($pdo, 'auth.logout', 'user', current_admin_id(), trim(($_SESSION['firstname'] ?? '') . ' ' . ($_SESSION['lastname'] ?? '')));
}
session_unset();
session_destroy();
// Remove the browser's copy of the session cookie too.
$cookie = session_get_cookie_params();
setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $cookie['path'], 'secure' => $cookie['secure'], 'httponly' => true, 'samesite' => 'Lax']);
header('Location: index.php');
exit;
