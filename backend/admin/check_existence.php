<?php
// Used by the Add User form to say right away if a username or email is taken.
const ADMIN_JSON_RESPONSE = true;
require_once __DIR__ . '/includes/bootstrap.php';
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') admin_access_denied(405, 'Use POST.');
require_admin_session($pdo, 'lookup');
if (!is_super_admin() || !csrf_ok()) admin_access_denied(403, 'Access denied.');

if (!is_string($_POST['value'] ?? null) || !in_array($_POST['field'] ?? '', ['username', 'email'], true)) {
  admin_access_denied(422, 'Choose a username or email to check.');
}

$field = $_POST['field'];
$stmt = $pdo->prepare("SELECT COUNT(*) FROM users WHERE $field = ?");
$stmt->execute([trim($_POST['value'])]);
echo json_encode(['exists' => $stmt->fetchColumn() > 0]);
