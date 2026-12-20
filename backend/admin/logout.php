<?php
// Signing out changes something, so it is a form post with the CSRF token (a link or image
// on another site can't sign an admin out). Anything else just goes back to the dashboard.
require_once 'includes/bootstrap.php';
require_admin_session($pdo, 'logout');
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !csrf_ok()) {
  header('Location: ' . (isset($_SESSION['user_id']) ? 'dashboard.php?page=dashboard' : 'index.php'));
  exit;
}
audit($pdo, 'auth.logout', 'user', current_admin_id(), trim(($_SESSION['firstname'] ?? '') . ' ' . ($_SESSION['lastname'] ?? '')));
end_admin_session();
header('Location: index.php');
exit;
