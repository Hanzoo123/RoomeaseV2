<?php
// Buffer even the page header. A failed query in a content page must never send a
// partial dashboard, an old redirect, or an exception message to the browser.
ob_start();

function admin_unavailable(int $status): void
{
  if (headers_sent()) exit;
  ob_clean();
  header_remove('Location');
  http_response_code($status);
  header('Cache-Control: no-store');
  if ($status === 503) header('Retry-After: 300');
  if (defined('ADMIN_JSON_RESPONSE')) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'Unable to complete the request. Please try again later.']);
    exit;
  }
  require_once __DIR__ . '/../../lib/status-page.php';
  render_status_page($status, '/', true);
  exit;
}

set_exception_handler(function (Throwable $error) {
  error_log('RoomEase admin: ' . $error);
  admin_unavailable(500);
});

register_shutdown_function(function () {
  $last = error_get_last();
  if ($last && in_array($last['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR, E_USER_ERROR], true)) {
    admin_unavailable(500);
  }
});
