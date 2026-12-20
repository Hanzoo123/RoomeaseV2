<?php
// Loaded first by every admin page: session, database connection and helpers.
date_default_timezone_set('Asia/Manila');
// Keep diagnostics in the PHP log, including for AJAX and local development.
require_once __DIR__ . '/error-handler.php';
require_once __DIR__ . '/../../lib/runtime.php';
setup_error_handling(false);

// Keep admin URLs private even when following an external link.
header('Referrer-Policy: same-origin');

// Maintenance applies to the two HTML entry points. Sign-out and JSON keep their own contracts.
if (defined('ADMIN_HTML_PAGE') && env_value('ROOMEASE_MAINTENANCE') === '1') {
  admin_unavailable(503);
}

// Its own session cookie, so signing in here never mixes with the React app's API session.
session_name('ROOMEASE_ADMIN');
session_set_cookie_params([
  'lifetime' => 0,
  'path' => '/',
  'httponly' => true,
  'samesite' => 'Lax',
  'secure' => roomease_is_https(),
]);
// PHP may delete an idle session file after 24 minutes; the admin panel decides for itself
// when to sign out (see session.php), so the file is kept for a few hours.
ini_set('session.gc_maxlifetime', '14400');
session_start();

// Hosted releases keep their private config files, so enforce this check here.
require_once __DIR__ . '/../../config/database.php';
require_safe_database($username, $password);
require_once __DIR__ . '/../config/conn.php';
require_once __DIR__ . '/functions.php';
require_once __DIR__ . '/session.php';
