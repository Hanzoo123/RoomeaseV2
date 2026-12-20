<?php
// Small helpers shared by the admin pages.
require_once __DIR__ . '/../../lib/validation.php';

const ADMIN_ROLES = ['super_admin', 'administrator'];
const ROLE_LABELS = ['super_admin' => 'Super Admin', 'administrator' => 'Admin', 'landlord' => 'Landlord', 'boarder' => 'Boarder'];

function e($value)
{
  return htmlspecialchars((string) ($value ?? ''), ENT_QUOTES, 'UTF-8');
}

function is_super_admin()
{
  return ($_SESSION['role'] ?? '') === 'super_admin';
}

function current_admin_id()
{
  return (int) ($_SESSION['user_id'] ?? 0);
}

function role_label($role)
{
  return ROLE_LABELS[$role] ?? ucfirst((string) $role);
}

function full_name($row)
{
  return trim(($row['first_name'] ?? '') . ' ' . ($row['last_name'] ?? ''));
}

function peso($amount)
{
  return '₱' . number_format((float) $amount, 0);
}

function client_ip()
{
  return substr($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0', 0, 45);
}

// ---------- CSRF: every form that changes something carries this token ----------

function csrf_token()
{
  if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
  }
  return $_SESSION['csrf_token'];
}

function csrf_field()
{
  return '<input type="hidden" name="csrf_token" value="' . e(csrf_token()) . '">';
}

function csrf_ok()
{
  return is_string($_POST['csrf_token'] ?? null) && hash_equals(csrf_token(), $_POST['csrf_token']);
}

// ---------- Toasts that survive a redirect (Post/Redirect/Get) ----------

function flash($message, $type = 'success')
{
  $_SESSION['flash'] = ['message' => $message, 'type' => $type];
}

function take_flash()
{
  $flash = $_SESSION['flash'] ?? null;
  unset($_SESSION['flash']);
  return $flash;
}

// Redirects to another admin page. dashboard.php buffers output, so this works mid-page.
function go($page, $params = [])
{
  header('Location: dashboard.php?' . http_build_query(['page' => $page] + $params));
  exit;
}

// ---------- Activity log and notifications ----------

// Records who did what. IP and browser are kept for sign-ins only (as in the PHP version).
function audit($pdo, $action, $targetType, $targetId, $targetLabel, $detail = null)
{
  $isSignIn = strpos($action, 'auth.') === 0;
  $stmt = $pdo->prepare('INSERT INTO audit_logs (actor_id, actor_role, action, target_type, target_id, target_label, detail, ip_address, user_agent)
    VALUES (:actor_id, :actor_role, :action, :target_type, :target_id, :target_label, :detail, :ip, :ua)');
  $stmt->execute([
    'actor_id' => current_admin_id() ?: null,
    'actor_role' => $_SESSION['role'] ?? null,
    'action' => $action,
    'target_type' => $targetType,
    'target_id' => $targetId,
    'target_label' => mb_substr((string) $targetLabel, 0, 200),
    'detail' => $detail !== null ? mb_substr((string) $detail, 0, 500) : null,
    'ip' => $isSignIn ? client_ip() : null,
    'ua' => $isSignIn ? mb_substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 120) : null,
  ]);
}

// The text cut to at most $max characters (ending in …), so it always fits its column.
function clip($text, $max)
{
  $text = (string) $text;
  return mb_strlen($text) > $max ? mb_substr($text, 0, $max - 1) . '…' : $text;
}

// A notification the landlord or boarder sees in the React app. Clipped to the column sizes,
// because a long reason plus the listing name would otherwise make the insert fail.
function notify($pdo, $userId, $title, $body, $link = null)
{
  $stmt = $pdo->prepare('INSERT INTO notifications (user_id, title, body, link) VALUES (?, ?, ?, ?)');
  $stmt->execute([$userId, clip($title, 150), clip($body, 500), $link !== null ? clip($link, 255) : null]);
}

// ---------- Display helpers ----------

// The same four states the React app shows landlords.
function listing_status($listing)
{
  if (!empty($listing['deleted_at'])) return ['key' => 'removed', 'label' => 'Removed', 'badge' => 'text-bg-dark'];
  if ($listing['moderation_status'] === 'approved') return ['key' => 'live', 'label' => 'Live', 'badge' => 'text-bg-success'];
  if ($listing['moderation_status'] === 'rejected') return ['key' => 'changes', 'label' => 'Needs changes', 'badge' => 'text-bg-danger'];
  return ['key' => 'review', 'label' => 'In review', 'badge' => 'text-bg-warning'];
}

function time_ago($datetime)
{
  if (!$datetime) return '—';
  $seconds = time() - strtotime($datetime);
  if ($seconds < 60) return 'just now';
  if ($seconds < 3600) return floor($seconds / 60) . ' min ago';
  if ($seconds < 86400) return floor($seconds / 3600) . ' hr ago';
  if ($seconds < 7 * 86400) {
    $days = floor($seconds / 86400);
    return $days == 1 ? 'yesterday' : "$days days ago";
  }
  return date('M j, Y', strtotime($datetime));
}

function nice_date($datetime, $withTime = false)
{
  if (!$datetime) return '—';
  return date($withTime ? 'M j, Y g:i A' : 'M j, Y', strtotime($datetime));
}

// "Chrome on Windows" from a browser's user-agent text, for the recent sign-ins list.
function browser_label($userAgent)
{
  $ua = (string) $userAgent;
  if ($ua === '') return 'Unknown device';
  $browser = 'Browser';
  foreach (['Edg' => 'Edge', 'OPR' => 'Opera', 'Firefox' => 'Firefox', 'Chrome' => 'Chrome', 'Safari' => 'Safari'] as $needle => $label) {
    if (stripos($ua, $needle) !== false) { $browser = $label; break; }
  }
  $system = 'another system';
  foreach (['Windows' => 'Windows', 'Android' => 'Android', 'iPhone' => 'iPhone', 'iPad' => 'iPad', 'Mac OS' => 'Mac', 'Linux' => 'Linux'] as $needle => $label) {
    if (stripos($ua, $needle) !== false) { $system = $label; break; }
  }
  return "$browser on $system";
}

// Sidebar badges: listings waiting for review and unread contact messages.
function sidebar_counts($pdo)
{
  return [
    'review' => (int) $pdo->query("SELECT COUNT(*) FROM boarding_houses WHERE moderation_status = 'pending' AND deleted_at IS NULL")->fetchColumn(),
    'inbox' => (int) $pdo->query('SELECT COUNT(*) FROM contact_messages WHERE is_read = 0')->fetchColumn(),
  ];
}

// The page the current request came from, limited to admin pages (used to return after a POST).
function return_to($fallbackPage)
{
  $target = $_POST['return'] ?? '';
  parse_str((string) parse_url($target, PHP_URL_QUERY), $query);
  $page = $query['page'] ?? '';
  if (!preg_match('/^[a-z_]+$/', $page)) return ['page' => $fallbackPage, 'params' => []];
  unset($query['page']);
  return ['page' => $page, 'params' => $query];
}
