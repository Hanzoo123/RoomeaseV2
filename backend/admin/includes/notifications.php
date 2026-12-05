<?php
// The notification bell: what happened lately that an admin may want to look at.
// Built from the data the panel already has (new and resent listings, contact messages and
// new accounts in the last two weeks), so nothing extra is stored except when each admin last
// cleared the bell (see preferences.php).

const NOTIFICATION_DAYS = 14;
const NOTIFICATION_LIMIT = 10;

// The three kinds of event as one list: kind, sub (what exactly), ref (id to link to),
// label, who, at (when).
function notification_union_sql()
{
  return "SELECT 'listing' AS kind, a.action AS sub, a.target_id AS ref, a.target_label AS label,
        TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS who, a.created_at AS at
      FROM audit_logs a LEFT JOIN users u ON u.user_id = a.actor_id
      WHERE a.action IN ('listing.submitted', 'listing.resubmitted') AND a.created_at >= :since_listings
    UNION ALL
    SELECT 'message', m.topic, m.contact_message_id, m.topic, m.name, m.created_at
      FROM contact_messages m WHERE m.created_at >= :since_messages
    UNION ALL
    SELECT 'account', u.role, u.user_id, u.role, TRIM(CONCAT(u.first_name, ' ', u.last_name)), u.created_at
      FROM users u WHERE u.role IN ('landlord', 'boarder') AND u.deleted_at IS NULL AND u.created_at >= :since_accounts";
}

// ['items' => the latest events, each with 'unseen' true/false, 'unseen' => how many are new]
// $seenAt is when the admin last cleared the bell; the first time, the last day counts as new.
function admin_notifications($pdo, $seenAt)
{
  $since = date('Y-m-d H:i:s', strtotime('-' . NOTIFICATION_DAYS . ' days'));
  $seenAt = $seenAt ?: date('Y-m-d H:i:s', strtotime('-1 day'));
  $params = ['since_listings' => $since, 'since_messages' => $since, 'since_accounts' => $since];

  $list = $pdo->prepare('SELECT * FROM (' . notification_union_sql() . ') e ORDER BY at DESC LIMIT ' . NOTIFICATION_LIMIT);
  $list->execute($params);
  $items = $list->fetchAll();
  foreach ($items as &$item) {
    $item['unseen'] = strtotime($item['at']) > strtotime($seenAt);
  }
  unset($item);

  $count = $pdo->prepare('SELECT COUNT(*) FROM (' . notification_union_sql() . ') e WHERE at > :seen');
  $count->execute($params + ['seen' => $seenAt]);
  return ['items' => $items, 'unseen' => (int) $count->fetchColumn()];
}

// How one event reads in the dropdown: icon, link and text (already escaped).
function notification_view($item)
{
  $who = e($item['who'] !== '' ? $item['who'] : 'Someone');
  $label = e($item['label']);
  switch ($item['kind']) {
    case 'listing':
      $resent = $item['sub'] === 'listing.resubmitted';
      return [
        'icon' => $resent ? 'fas fa-redo text-primary' : 'fas fa-file-alt text-primary',
        'href' => 'dashboard.php?page=view_listing&id=' . (int) $item['ref'],
        'html' => "<b>$who</b> " . ($resent ? 'resubmitted' : 'submitted') . " <b>$label</b> for review",
      ];
    case 'message':
      return [
        'icon' => 'far fa-envelope text-danger',
        'href' => 'dashboard.php?page=inbox&view=' . (int) $item['ref'],
        'html' => "New message from <b>$who</b>: $label",
      ];
    default:
      return [
        'icon' => 'fas fa-user-plus text-success',
        'href' => 'dashboard.php?page=view_account&id=' . (int) $item['ref'],
        'html' => "New " . e(role_label($item['sub'])) . " joined: <b>$who</b>",
      ];
  }
}
