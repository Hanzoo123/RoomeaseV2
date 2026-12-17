<?php
// Small JSON endpoint behind the Appearance panel and the notification bell: saves the
// signed-in admin's theme and colour, and marks notifications as read. Same checks as
// the pages: a signed-in admin and the CSRF token.
const ADMIN_JSON_RESPONSE = true;
require_once __DIR__ . '/includes/bootstrap.php';
require_once 'includes/preferences.php';
header('Content-Type: application/json');

function reply($status, $body)
{
  http_response_code($status);
  echo json_encode($body);
  exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') reply(405, ['ok' => false, 'error' => 'Use POST.']);
if (!isset($_SESSION['user_id'])) reply(401, ['ok' => false, 'error' => 'Please sign in again.']);
if (!csrf_ok()) reply(403, ['ok' => false, 'error' => 'Your session expired. Reload the page.']);

// Still an active admin? (dashboard.php makes the same check on every page.)
$me = $pdo->prepare('SELECT * FROM users WHERE user_id = ?');
$me->execute([current_admin_id()]);
$me = $me->fetch();
if (!$me || !$me['is_active'] || $me['deleted_at'] || !in_array($me['role'], ADMIN_ROLES, true) || production_demo_account($me)) {
  reply(401, ['ok' => false, 'error' => 'Please sign in again.']);
}

$action = $_POST['action'] ?? '';
try {
  if ($action === 'save') {
    $changes = [];
    if (isset($_POST['theme'])) {
      if (!isset(THEMES[$_POST['theme']])) reply(422, ['ok' => false, 'error' => 'Unknown theme.']);
      $changes['theme'] = $_POST['theme'];
    }
    if (isset($_POST['accent'])) {
      if (!isset(ACCENTS[$_POST['accent']])) reply(422, ['ok' => false, 'error' => 'Unknown colour.']);
      $changes['accent'] = $_POST['accent'];
    }
    reply(200, ['ok' => true, 'prefs' => save_admin_prefs($pdo, $changes)]);
  }
  if ($action === 'reset') {
    reply(200, ['ok' => true, 'prefs' => save_admin_prefs($pdo, ['theme' => DEFAULT_PREFS['theme'], 'accent' => DEFAULT_PREFS['accent']])]);
  }
  if ($action === 'notifications_read') {
    reply(200, ['ok' => true, 'prefs' => save_admin_prefs($pdo, ['notif_seen' => date('Y-m-d H:i:s')])]);
  }
} catch (PDOException $e) {
  error_log('Saving admin preferences failed: ' . $e->getMessage());
  reply(500, ['ok' => false, 'error' => 'Could not save that. Please try again.']);
}
reply(400, ['ok' => false, 'error' => 'Unknown action.']);
