<?php
const ADMIN_HTML_PAGE = true;
require_once __DIR__ . '/includes/bootstrap.php';

if (!isset($_SESSION['user_id'])) {
  header("Location: index.php");
  exit;
}

// Signed out if an admin deactivated or removed this account in the meantime.
$me = $pdo->prepare('SELECT * FROM users WHERE user_id = ?');
$me->execute([current_admin_id()]);
$me = $me->fetch();
if (!$me || !$me['is_active'] || $me['deleted_at'] || !in_array($me['role'], ADMIN_ROLES, true) || production_demo_account($me)) {
  session_unset();
  session_destroy();
  header("Location: index.php");
  exit;
}
$_SESSION['role'] = $me['role'];

// Signed out after a while with nothing clicked (30 minutes; ROOMEASE_ADMIN_IDLE_MINUTES in .env
// changes it), so a computer left open doesn't stay signed in. Each page load restarts the clock.
$idleMinutes = max(5, (int) env_value('ROOMEASE_ADMIN_IDLE_MINUTES', 30));
if (isset($_SESSION['last_seen']) && time() - (int) $_SESSION['last_seen'] > $idleMinutes * 60) {
  session_unset();
  session_destroy();
  header("Location: index.php?timeout=1");
  exit;
}
$_SESSION['last_seen'] = time();
$_SESSION['must_change_password'] = (bool) $me['must_change_password'];

// page => [file, who may open it]. 'admin' = admins and super admins.
$pages = [
  'dashboard'    => ['content/home.php', 'admin'],
  'listings'     => ['content/listings.php', 'admin'],
  'view_listing' => ['content/view_listing.php', 'admin'],
  'accounts'     => ['content/accounts.php', 'admin'],
  'view_account' => ['content/view_account.php', 'admin'],
  'inbox'        => ['content/inbox.php', 'admin'],
  'reports'      => ['content/reports.php', 'admin'],
  'profile'      => ['content/profile.php', 'admin'],
  // Admin accounts (the template's User Management pages): super admins only.
  'view_users'   => ['content/view_users.php', 'super_admin'],
  'add_user'     => ['content/add_user.php', 'super_admin'],
  'update_user'  => ['content/update_user.php', 'super_admin'],
  'activity'     => ['content/activity.php', 'super_admin'],
  '404'          => ['content/404.php', 'admin'],
  '403'          => ['content/403.php', 'admin'],
  'forbidden'    => ['content/403.php', 'admin'],
];

$page = $_GET['page'] ?? '404';
if (!is_string($page) || !isset($pages[$page])) {
  $page = '404';
}
if ($pages[$page][1] === 'super_admin' && !is_super_admin()) {
  $page = 'forbidden';
}
// An admin given a temporary password sets their own before doing anything else.
if ($_SESSION['must_change_password'] && $page !== 'profile') {
  flash('Please choose a new password before you continue.', 'warning');
  go('profile');
}

// Opening a contact message marks it read, before the sidebar counts unread ones.
if ($page === 'inbox' && isset($_GET['view']) && $_SERVER['REQUEST_METHOD'] === 'GET') {
  $pdo->prepare('UPDATE contact_messages SET is_read = 1 WHERE contact_message_id = ?')->execute([(int) $_GET['view']]);
}

$toast_message = '';
$toast_type = '';
$page_script = '';
// Detail tables need sorting, but only report and directory pages export files.
$hasExports = in_array($page, ['listings', 'accounts', 'inbox', 'reports', 'view_users', 'activity'], true);
$hasTables = $hasExports || in_array($page, ['view_listing', 'view_account'], true);
$counts = sidebar_counts($pdo);

// This admin's saved look (theme and colour), photo and notifications.
require_once 'includes/preferences.php';
require_once 'includes/avatar.php';
require_once 'includes/notifications.php';
$prefs = admin_prefs($pdo);
$notifications = admin_notifications($pdo, $prefs['notif_seen']);
$adminUser = ['first_name' => $me['first_name'], 'last_name' => $me['last_name'], 'avatar_path' => $me['avatar_path']];
?>

<!DOCTYPE html>
<html lang="en" data-theme="<?php echo e($prefs['theme']); ?>" data-accent="<?php echo e($prefs['accent']); ?>">
<?php require_once 'includes/head.php';?>
<body class="layout-fixed sidebar-expand-lg sidebar-mini bg-body-tertiary">
<script>
  // Restore the menu width before layout, including when switching between short and long pages.
  const desktopMenu = window.matchMedia('(min-width: 992px)');
  function restoreMenu() {
    try {
      const compact = sessionStorage.getItem('roomease.admin.compact') === '1';
      document.body.classList.toggle('sidebar-collapse', !desktopMenu.matches || compact);
      document.body.classList.remove('sidebar-open');
    } catch { /* AdminLTE still handles the menu when storage is disabled. */ }
  }
  restoreMenu();
  window.addEventListener('pagehide', () => {
    if (!desktopMenu.matches) return;
    try {
      sessionStorage.setItem('roomease.admin.compact', document.body.classList.contains('sidebar-collapse') ? '1' : '0');
    } catch { /* Storage is optional. */ }
  });
  window.addEventListener('pageshow', event => { if (event.persisted) restoreMenu(); });
</script>
<div class="app-wrapper">
<?php
require_once 'includes/navbar.php';
require_once 'includes/sidebar.php';

require_once $pages[$page][0];

require_once 'includes/footer.php';

// A toast set before a redirect (flash) is shown on the page the browser lands on.
if (empty($toast_message) && ($flash = take_flash())) {
  $toast_message = $flash['message'];
  $toast_type = $flash['type'];
}
?>
</div>
<?php require_once 'includes/appearance.php'; ?>
<!-- REQUIRED SCRIPTS -->
<!-- jQuery remains for DataTables, Toastr and form handlers. -->
<script src="plugins/jquery/jquery.min.js"></script>
<!-- Bootstrap 5 -->
<script src="plugins/bootstrap/js/bootstrap.bundle.min.js?v=5.3.8"></script>
<?php if ($hasTables): ?>
<script src="plugins/datatables/jquery.dataTables.min.js?v=5"></script>
<script src="plugins/datatables-bs5/js/dataTables.bootstrap5.min.js?v=5"></script>
<script src="plugins/datatables-responsive/js/dataTables.responsive.min.js?v=5"></script>
<script src="plugins/datatables-responsive/js/responsive.bootstrap5.min.js?v=5"></script>
<?php endif; ?>
<?php if ($hasExports): ?>
<script src="plugins/datatables-buttons/js/dataTables.buttons.min.js?v=5"></script>
<script src="plugins/datatables-buttons/js/buttons.bootstrap5.min.js?v=5"></script>
<script src="plugins/jszip/jszip.min.js"></script>
<script src="plugins/pdfmake/pdfmake.min.js"></script>
<script src="plugins/pdfmake/vfs_fonts.js"></script>
<script src="plugins/datatables-buttons/js/buttons.html5.min.js?v=5"></script>
<script src="plugins/datatables-buttons/js/buttons.print.min.js?v=5"></script>
<script src="plugins/datatables-buttons/js/buttons.colVis.min.js?v=5"></script>
<?php endif; ?>
<?php if ($page === 'reports'): ?>
<!-- ChartJS -->
<script src="plugins/chart.js/Chart.min.js"></script>
<?php endif; ?>
<!-- AdminLTE App -->
<script src="dist/js/adminlte.min.js?v=4.10.5"></script>
<!-- Toastr JS -->
<script src="plugins/toastr/toastr.min.js"></script>
<script>
  toastr.options.escapeHtml = true;

  <?php if ($hasTables): ?>
  // Initialize before the first dashboard snapshot to avoid a jump when controls appear.
  (function () {
    <?php if ($hasExports): ?>
    var exportColumns = ':not(.no-export)';

    function cellText(cell) {
      return cell.textContent.replace(/\s+/g, ' ').trim();
    }

    var textExportOptions = {
      columns: exportColumns,
      format: {
        body: function (_data, _row, _column, cell) {
          var text = cellText(cell);
          // Spreadsheet applications may read cells that start with these characters as formulas.
          return /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
        }
      }
    };
    var printExportOptions = {
      columns: exportColumns,
      format: {
        body: function (_data, _row, _column, cell) {
          // DataTables Print inserts exported cells as HTML. Serialize the cell as plain text.
          var text = document.createElement('span');
          text.textContent = cellText(cell);
          return text.innerHTML;
        }
      }
    };

    <?php if ($page === 'inbox'): ?>
    <?php require 'includes/inbox_script.php'; ?>
    <?php else: ?>
    const directory = $('#example1').DataTable({
      responsive: true, autoWidth: false, order: [],
      dom: '<"directory-tools"fB>t<"directory-footer"ip>',
      language: {
        search: '', searchPlaceholder: 'Search this list',
        info: '_START_–_END_ of _TOTAL_', infoEmpty: '0 results',
        infoFiltered: ' (from _MAX_)',
        zeroRecords: 'No matches. Try a different search.',
        emptyTable: 'No records in this view.'
      },
      buttons: [
        {
          extend: 'collection', text: '<i class="fas fa-download me-2"></i>Export',
          autoClose: true, align: 'button-right',
          buttons: ['copy', 'csv', 'excel', 'pdf', 'print'].map(extend => ({
            extend, exportOptions: extend === 'print' ? printExportOptions : textExportOptions
          }))
        },
        {
          extend: 'colvis', text: '<i class="fas fa-columns me-2"></i>Columns',
          align: 'button-right', columns: ':not(.no-export):not(:first-child)'
        }
      ]
    })
    const tools = directory.table().container().querySelector('.directory-tools')
    tools.querySelector('input').setAttribute('aria-label', 'Search this list')
    document.querySelector('.directory-tabs .active')?.setAttribute('aria-current', 'page')
    <?php endif; ?>
    <?php else: ?>
    $('#example2').DataTable({
      "paging": true,
      "lengthChange": false,
      "searching": false,
      "ordering": true,
      "order": [],
      "info": true,
      "autoWidth": false,
      "responsive": true,
    });
    <?php endif; ?>
  })();
  <?php endif; ?>
</script>
<script>
$(document).ready(function() {
    // Reason dialogs (reject a listing, remove it, deactivate an account): the button that
    // opens one passes the id and name, and the quick reasons fill in the text box.
    $('.modal[data-reason-modal]').on('show.bs.modal', function (event) {
        const button = $(event.relatedTarget);
        $(this).find('input[name="id"]').val(button.attr('data-id'));
        $(this).find('.target-name').text(button.attr('data-name'));
        $(this).find('textarea').val('');
    });
    $('[data-review-draft]').on('click', function () {
        const reason = $(this).closest('.modal').find('textarea');
        if (reason.val().trim() && !confirm('Replace your current reason with the checklist draft?')) return;
        reason.val(this.dataset.reviewDraft).attr('rows', 6).focus();
    });
    $('.quick-reason').on('click', function () {
        $(this).closest('.modal').find('textarea').val($(this).text().trim()).focus();
    });
    $('form[data-confirm]').on('submit', function () {
        return confirm($(this).data('confirm'));
    });
});
</script>
<?php if (!empty($page_script)): ?>
<script>
<?php echo $page_script; ?>
</script>
<?php endif; ?>

<!-- Toastr Notification Trigger -->
<?php if (!empty($toast_message)): ?>
<script>
  $(function() {
    toastr.<?php echo in_array($toast_type, ['success', 'error', 'warning', 'info'], true) ? $toast_type : 'info'; ?>(<?php echo json_encode($toast_message, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_INVALID_UTF8_SUBSTITUTE); ?>, 'System Notification', {
        positionClass: 'toast-top-right',
        timeOut: 5000
    });

    // Optional: Reset form on success
    <?php if ($toast_type === 'success'): ?>
      if ($('#addUserForm').length) { $('#addUserForm')[0].reset(); }
      $('.is-valid').removeClass('is-valid');
    <?php endif; ?>
  });
</script>
<?php endif; ?>
</body>
</html>
