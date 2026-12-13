<?php
// Used by the Add User form to say right away if a username or email is taken.
const ADMIN_JSON_RESPONSE = true;
require_once __DIR__ . '/includes/bootstrap.php';
header('Content-Type: application/json');

// Only a signed-in super admin may ask, so this can't be used to probe for accounts.
$allowed = isset($_SESSION['user_id']) && is_super_admin() && csrf_ok();
if ($allowed && is_production()) {
  // A session created before changing to production must not keep a demo account signed in.
  $stmt = $pdo->prepare('SELECT * FROM users WHERE user_id = ?');
  $stmt->execute([current_admin_id()]);
  $account = $stmt->fetch();
  $allowed = $account && !is_demo_account($account);
}
if (!$allowed) {
  http_response_code(403);
  echo json_encode(['exists' => false]);
  exit;
}

if (isset($_POST['field']) && isset($_POST['value'])) {
  $field = $_POST['field'];
  $value = trim($_POST['value']);

  if (!in_array($field, ['username', 'email'], true)) {
    echo json_encode(['exists'=> false]);
    exit;
  }

  $stmt = $pdo->prepare("SELECT COUNT(*) FROM users WHERE $field = :value");
  $stmt->execute(['value' => $value]);
  $count = $stmt->fetchColumn();

  echo json_encode(['exists' => ($count > 0)]);
}
?>
