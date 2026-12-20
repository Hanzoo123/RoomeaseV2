<?php
// Messages sent through the Contact Us page of the website.
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['inbox_action'])) {
  $id = (int) ($_POST['id'] ?? 0);
  if (!csrf_ok()) {
    flash('Your session expired. Please try again.', 'error');
  } elseif ($_POST['inbox_action'] === 'read_all') {
    $marked = $pdo->exec('UPDATE contact_messages SET is_read = 1 WHERE is_read = 0');
    flash($marked ? ($marked == 1 ? '1 message marked as read.' : "$marked messages marked as read.") : 'There were no unread messages.', $marked ? 'success' : 'info');
    go('inbox');
  } elseif ($_POST['inbox_action'] === 'read') {
    $pdo->prepare('UPDATE contact_messages SET is_read = 1 WHERE contact_message_id = ?')->execute([$id]);
    flash('Marked as read.');
  } elseif ($_POST['inbox_action'] === 'unread') {
    $pdo->prepare('UPDATE contact_messages SET is_read = 0 WHERE contact_message_id = ?')->execute([$id]);
    flash('Marked as unread.', 'info');
    go('inbox');
  } elseif ($_POST['inbox_action'] === 'delete') {
    $pdo->prepare('DELETE FROM contact_messages WHERE contact_message_id = ?')->execute([$id]);
    flash('Message deleted.', 'info');
    go('inbox');
  }
  go('inbox', ['view' => $id]);
}

$open = null;
if (isset($_GET['view'])) {
  $stmt = $pdo->prepare('SELECT * FROM contact_messages WHERE contact_message_id = ?');
  $stmt->execute([(int) $_GET['view']]);
  $open = $stmt->fetch();
  if (!$open) {
    flash('That message no longer exists. It may have been deleted.', 'warning');
    go('inbox');
  }
}
$show = ($_GET['show'] ?? '') === 'unread' ? 'unread' : 'all';
$messages = $pdo->query('SELECT * FROM contact_messages ' . ($show === 'unread' ? 'WHERE is_read = 0 ' : '') . 'ORDER BY created_at DESC, contact_message_id DESC')->fetchAll();
$listUrl = 'dashboard.php?page=inbox' . ($show === 'unread' ? '&show=unread' : '');

function sender_badge($name)
{
  $parts = preg_split('/\s+/u', trim($name));
  $letters = initials(['first_name' => $parts[0], 'last_name' => count($parts) > 1 ? end($parts) : '']);
  return '<span aria-hidden="true" class="mail-avatar tone-' . (crc32($name) % 4) . '">' . e($letters) . '</span>';
}
?>
<main class="app-main mailbox <?php echo $open ? 'is-reading' : ''; ?>">
  <div class="app-content-header">
    <div class="container-fluid d-flex align-items-center gap-2 flex-wrap">
      <h1 class="m-0 me-auto">Contact Inbox</h1>
      <?php if ($counts['inbox']): ?>
      <form method="post" data-confirm="Mark all unread messages in the inbox as read?">
        <?php echo csrf_field(); ?>
        <button class="btn mail-tool" name="inbox_action" value="read_all" aria-label="Mark all as read" title="Mark all as read"><i class="fas fa-check-double"></i><span class="d-none d-sm-inline"> Mark all as read</span></button>
      </form>
      <?php endif; ?>
      <div class="dropdown" id="mail-export" hidden>
        <button class="btn mail-tool dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Export" title="Export"><i class="fas fa-download"></i><span class="d-none d-sm-inline"> Export</span></button>
        <div class="dropdown-menu dropdown-menu-end"></div>
      </div>
    </div>
  </div>
  <div class="app-content"><div class="container-fluid">
    <div class="mail-layout">
      <section class="mail-list" aria-label="Contact messages">
        <div class="mail-tools">
          <div class="mail-search" hidden>
            <i class="fas fa-search" aria-hidden="true"></i>
            <input type="search" class="form-control" id="mail-search" placeholder="Search messages" aria-label="Search sender, email, topic or message">
          </div>
          <nav class="mail-tabs" aria-label="Message filters">
            <a class="nav-link" href="dashboard.php?page=inbox" <?php if ($show === 'all') echo 'aria-current="page"'; ?>>All messages</a>
            <a class="nav-link" href="dashboard.php?page=inbox&amp;show=unread" <?php if ($show === 'unread') echo 'aria-current="page"'; ?>>Unread <span><?php echo (int) $counts['inbox']; ?></span></a>
            <button hidden class="btn ms-auto" id="mail-sort" title="Newest first" aria-label="Newest first, switch to oldest first"><i class="fas fa-sort-amount-down"></i></button>
          </nav>
        </div>
        <div class="mail-scroll">
        <?php if ($messages): ?>
          <table id="mail-table" aria-label="Messages">
            <thead><tr><th class="no-export">Message preview</th><th>From</th><th>Email</th><th>Topic</th><th>Message</th><th>Received</th><th>Status</th></tr></thead>
            <tbody>
            <?php foreach ($messages as $m):
              $id = (int) $m['contact_message_id'];
              $selected = $open && (int) $open['contact_message_id'] === $id;
            ?>
              <tr>
                <td>
                  <a class="mail-entry list-group-item-action <?php echo $m['is_read'] ? '' : 'is-new'; ?>" href="<?php echo e($listUrl); ?>&amp;view=<?php echo $id; ?>" <?php if ($selected) echo 'aria-current="true"'; ?>>
                    <?php echo sender_badge($m['name']); ?>
                    <span class="mail-summary">
                      <span class="d-flex align-items-center gap-2">
                        <strong class="text-truncate"><?php echo e($m['name']); ?></strong>
                        <?php if (!$m['is_read']): ?><span class="mail-dot"><span class="visually-hidden">Unread</span></span><?php endif; ?>
                        <small class="ms-auto text-nowrap"><?php echo e(date('M j', strtotime($m['created_at']))); ?></small>
                      </span>
                      <span class="d-block text-truncate mail-subject"><?php echo e($m['topic']); ?></span>
                      <span class="mail-snippet"><?php echo e(mb_strimwidth($m['message'], 0, 140, '…')); ?></span>
                    </span>
                  </a>
                </td>
                <td><?php echo e($m['name']); ?></td>
                <td><?php echo e($m['email']); ?></td>
                <td><?php echo e($m['topic']); ?></td>
                <td><?php echo e($m['message']); ?></td>
                <td><?php echo e($m['created_at']); ?></td>
                <td><?php echo $m['is_read'] ? 'Read' : 'Unread'; ?></td>
              </tr>
            <?php endforeach; ?>
            </tbody>
          </table>
        <?php else: ?>
          <p class="text-center p-4 text-muted"><?php echo $show === 'unread' ? 'You’re all caught up. No unread messages.' : 'Messages from the contact form will appear here.'; ?></p>
        <?php endif; ?>
        </div>
      </section>
      <?php if ($open): ?>
      <article class="mail-reader" aria-labelledby="mail-title">
        <div class="mail-actions">
          <a href="<?php echo e($listUrl); ?>" class="btn mail-back me-auto"><i class="fas fa-arrow-left"></i> Inbox</a>
          <form method="post">
            <?php echo csrf_field(); ?>
            <input type="hidden" name="id" value="<?php echo (int) $open['contact_message_id']; ?>">
            <?php if ($open['is_read']): ?>
            <button class="btn" name="inbox_action" value="unread"><i class="far fa-envelope"></i> Mark unread</button>
            <?php else: ?>
            <button class="btn" name="inbox_action" value="read"><i class="far fa-envelope-open"></i> Mark read</button>
            <?php endif; ?>
          </form>
          <form method="post" data-confirm="Delete this message? This can't be undone.">
            <?php echo csrf_field(); ?>
            <input type="hidden" name="id" value="<?php echo (int) $open['contact_message_id']; ?>">
            <button class="btn text-danger" name="inbox_action" value="delete" aria-label="Delete message" title="Delete message"><i class="far fa-trash-alt"></i></button>
          </form>
        </div>
        <div class="mail-body">
          <h2 id="mail-title"><?php echo e($open['topic']); ?></h2>
          <div class="mail-sender">
            <?php echo sender_badge($open['name']); ?>
            <div><strong><?php echo e($open['name']); ?></strong><div class="text-muted"><?php echo e($open['email']); ?></div></div>
            <small><?php echo e(nice_date($open['created_at'], true)); ?></small>
          </div>
          <p class="mail-text"><?php echo e($open['message']); ?></p>
          <a class="btn bg-olive" href="mailto:<?php echo e($open['email']); ?>?subject=<?php echo rawurlencode('Re: ' . $open['topic']); ?>&amp;body=<?php echo rawurlencode('Hi ' . strtok($open['name'], ' ') . ",\n\n\n\n— The RoomEase team"); ?>"><i class="fas fa-reply"></i> Reply by email</a>
        </div>
      </article>
      <?php else: ?>
      <div class="mail-welcome">
        <i class="far fa-envelope-open" aria-hidden="true"></i>
        <h2><?php echo $messages ? 'Select a message' : 'Inbox is clear'; ?></h2>
        <?php if ($messages): ?><p>Choose a message to read it and reply by email.</p><?php endif; ?>
      </div>
      <?php endif; ?>
    </div>
  </div></div>
</main>
