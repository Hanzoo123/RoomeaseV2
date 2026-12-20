<?php
// How the PHP side runs: development (the default) or production, set in .env:
//
//   ROOMEASE_ENV=production
//
// In production, PHP errors are never shown on a page (they would reveal file paths and
// database details). In both modes, errors are written to backend/logs/php-errors.log.

require_once __DIR__ . '/env.php';
require_once __DIR__ . '/demo-accounts.php';

define('LOGS_DIR', env_value('ROOMEASE_LOG_DIR', __DIR__ . '/../logs'));

function is_production()
{
  return strtolower(trim(env_value('ROOMEASE_ENV', 'development'))) === 'production';
}

// Only trust a proxy that the operator explicitly named and that overwrites
// X-Forwarded-Proto. Do not use forwarded client IP headers as a trust signal.
function roomease_is_https(): bool
{
  if (in_array(strtolower($_SERVER['HTTPS'] ?? ''), ['on', '1', 'true'], true)) return true;
  $peer = $_SERVER['REMOTE_ADDR'] ?? '';
  $trusted = array_map('trim', explode(',', env_value('ROOMEASE_TRUSTED_PROXIES')));
  return $peer !== '' && in_array($peer, $trusted, true)
    && strtolower(trim($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
}

// A fixed deployment URL for links sent to other browsers and OAuth callbacks.
function production_site_url(): ?string
{
  $url = trim(env_value('ROOMEASE_SITE_URL'));
  $parts = parse_url($url);
  if (!filter_var($url, FILTER_VALIDATE_URL) || ($parts['scheme'] ?? '') !== 'https'
      || empty($parts['host']) || array_intersect(['user', 'pass', 'query', 'fragment'], array_keys($parts))) return null;
  return rtrim($url, '/') . '/';
}

function require_safe_database($user, $password): void
{
  if (is_production() && (in_array(strtolower(trim((string) $user)), ['', 'root'], true)
      || trim((string) $password) === '')) {
    throw new RuntimeException('A dedicated application database account and password are required in production.');
  }
}

function roomease_security_headers(): void
{
  if (PHP_SAPI === 'cli' || headers_sent()) return;
  header('X-Content-Type-Options: nosniff');
  header('X-Frame-Options: SAMEORIGIN');
  header('Referrer-Policy: strict-origin-when-cross-origin');
  header('Permissions-Policy: camera=(), microphone=(), geolocation=(self)');
  header("Content-Security-Policy: object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self'");
  if (!is_production()) return;
  if (roomease_is_https()) {
    // Opt in only once the operator has verified TLS on this exact host.
    $seconds = min(31536000, (int) env_value('ROOMEASE_HSTS_SECONDS', '0'));
    if ($seconds > 0) header("Strict-Transport-Security: max-age=$seconds");
    return;
  }
  // The CLI server is used in isolated integration tests without a TLS terminator.
  if (PHP_SAPI === 'cli-server' && in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) return;
  http_response_code(403);
  header('Cache-Control: no-store');
  header('Content-Type: text/plain; charset=utf-8');
  exit('RoomEase requires HTTPS. Please use the secure site address.');
}

// The folder for logs (and its .htaccess, so Apache never serves them), created if needed.
function logs_dir()
{
  if (!is_dir(LOGS_DIR)) @mkdir(LOGS_DIR, 0775, true);
  if (!is_file(LOGS_DIR . '/.htaccess')) @file_put_contents(LOGS_DIR . '/.htaccess', "Require all denied\n");
  return LOGS_DIR;
}

// Errors go to backend/logs/php-errors.log. $showOnPage: whether a page may show them in
// development (the admin panel does; the API never does, it answers in JSON).
function setup_error_handling($showOnPage)
{
  roomease_security_headers();
  ini_set('session.use_strict_mode', '1');
  ini_set('session.use_only_cookies', '1');
  error_reporting(E_ALL);
  ini_set('log_errors', '1');
  if (is_writable(logs_dir())) ini_set('error_log', LOGS_DIR . '/php-errors.log');
  ini_set('display_errors', $showOnPage && !is_production() ? '1' : '0');
}

// What a page may say about an exception: the details in development, a plain sentence in
// production (the details go to the error log).
function error_text(Throwable $error, $plain = 'Something went wrong. Please try again, or check backend/logs/php-errors.log.')
{
  if (!is_production()) return $error->getMessage();
  error_log('RoomEase: ' . $error);
  return $plain;
}
