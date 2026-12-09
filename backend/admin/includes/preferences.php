<?php
// Each admin's own settings: light/dark theme, accent colour, and when they last cleared the
// notification bell. Kept in site_settings (a key/value table) under admin_prefs_<user id>,
// so they follow the admin to any browser and no table needs a new column.

const THEMES = ['auto' => 'Match my device', 'light' => 'Light', 'dark' => 'Dark'];

// name => [label, colour]. White text stays readable on every one of them.
const ACCENTS = [
  'green' => ['Green', '#3d9970'],
  'teal' => ['Teal', '#0f766e'],
  'blue' => ['Blue', '#2563eb'],
  'indigo' => ['Indigo', '#4f46e5'],
  'purple' => ['Purple', '#7c3aed'],
  'pink' => ['Pink', '#db2777'],
  'red' => ['Red', '#dc2626'],
  'orange' => ['Orange', '#c2410c'],
  'slate' => ['Slate', '#475569'],
];

const DEFAULT_PREFS = ['theme' => 'auto', 'accent' => 'green', 'notif_seen' => null];

function prefs_key($userId)
{
  return 'admin_prefs_' . (int) $userId;
}

// The signed-in admin's settings, with anything missing or invalid replaced by the default.
function admin_prefs($pdo)
{
  $prefs = DEFAULT_PREFS;
  try {
    $stmt = $pdo->prepare('SELECT setting_value FROM site_settings WHERE setting_key = ?');
    $stmt->execute([prefs_key(current_admin_id())]);
    $saved = json_decode((string) $stmt->fetchColumn(), true);
  } catch (PDOException $e) {
    $saved = null;   // a missing table must not stop the panel from loading
  }
  if (is_array($saved)) {
    if (isset($saved['theme']) && isset(THEMES[$saved['theme']])) $prefs['theme'] = $saved['theme'];
    if (isset($saved['accent']) && isset(ACCENTS[$saved['accent']])) $prefs['accent'] = $saved['accent'];
    if (isset($saved['notif_seen']) && strtotime((string) $saved['notif_seen'])) $prefs['notif_seen'] = $saved['notif_seen'];
  }
  return $prefs;
}

// Saves the given settings (only theme, accent and notif_seen are accepted) over the current ones.
function save_admin_prefs($pdo, array $changes)
{
  $prefs = admin_prefs($pdo);
  foreach (array_intersect_key($changes, DEFAULT_PREFS) as $key => $value) {
    $prefs[$key] = $value;
  }
  $stmt = $pdo->prepare('INSERT INTO site_settings (setting_key, setting_value, created_by, updated_by) VALUES (?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)');
  $stmt->execute([prefs_key(current_admin_id()), json_encode($prefs), current_admin_id(), current_admin_id()]);
  return $prefs;
}
