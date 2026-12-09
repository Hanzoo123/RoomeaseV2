<?php
require_once 'includes/bootstrap.php';
// Buffer the page so content pages can still redirect after a form is submitted.
ob_start();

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
  'forbidden'    => ['content/403.php', 'admin'],
];

$page = $_GET['page'] ?? '404';
if (!isset($pages[$page])) {
  $page = '404';
}
if ($pages[$page][1] === 'super_admin' && !is_super_admin()) {
  header("Location: dashboard.php?page=forbidden");
  exit;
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
$counts = sidebar_counts($pdo);

// This admin's saved look (theme and colour), photo and notifications.
require_once 'includes/preferences.php';
require_once 'includes/avatar.php';
require_once 'includes/notifications.php';
$prefs = admin_prefs($pdo);
$isDark = $prefs['theme'] === 'dark';        // "auto" is settled in the browser (roomease-theme.js)
$notifications = admin_notifications($pdo, $prefs['notif_seen']);
$adminUser = ['first_name' => $me['first_name'], 'last_name' => $me['last_name'], 'avatar_path' => $me['avatar_path']];
?>

<!DOCTYPE html>
<html lang="en" data-theme="<?php echo e($prefs['theme']); ?>" data-accent="<?php echo e($prefs['accent']); ?>">
<?php require_once 'includes/head.php';?>
<body class="hold-transition sidebar-mini layout-fixed layout-navbar-fixed<?php echo $isDark ? ' dark-mode' : ''; ?>">
<script>if (window.RoomEase) RoomEase.paint();</script>
<div class="wrapper">
<?php
require_once 'includes/navbar.php';
require_once 'includes/sidebar.php';

require_once $pages[$page][0];

require_once 'includes/footer.php';
require_once 'includes/appearance.php';

// A toast set before a redirect (flash) is shown on the page the browser lands on.
if (empty($toast_message) && ($flash = take_flash())) {
  $toast_message = $flash['message'];
  $toast_type = $flash['type'];
}
?>
</div>
<!-- ./wrapper -->
<script>if (window.RoomEase) RoomEase.paint();</script>
<!-- REQUIRED SCRIPTS -->
<!-- jQuery -->
<script src="plugins/jquery/jquery.min.js"></script>
<!-- Bootstrap 4 -->
<script src="plugins/bootstrap/js/bootstrap.bundle.min.js"></script>
<!-- DataTables  & Plugins -->
<script src="plugins/datatables/jquery.dataTables.min.js"></script>
<script src="plugins/datatables-bs4/js/dataTables.bootstrap4.min.js"></script>
<script src="plugins/datatables-responsive/js/dataTables.responsive.min.js"></script>
<script src="plugins/datatables-responsive/js/responsive.bootstrap4.min.js"></script>
<script src="plugins/datatables-buttons/js/dataTables.buttons.min.js"></script>
<script src="plugins/datatables-buttons/js/buttons.bootstrap4.min.js"></script>
<script src="plugins/jszip/jszip.min.js"></script>
<script src="plugins/pdfmake/pdfmake.min.js"></script>
<script src="plugins/pdfmake/vfs_fonts.js"></script>
<script src="plugins/datatables-buttons/js/buttons.html5.min.js"></script>
<script src="plugins/datatables-buttons/js/buttons.print.min.js"></script>
<script src="plugins/datatables-buttons/js/buttons.colVis.min.js"></script>
<?php if ($page === 'reports'): ?>
<!-- ChartJS -->
<script src="plugins/chart.js/Chart.min.js"></script>
<?php endif; ?>
<!-- AdminLTE App -->
<script src="dist/js/adminlte.min.js"></script>
<!-- Toastr JS -->
<script src="plugins/toastr/toastr.min.js"></script>
<script>
  toastr.options.escapeHtml = true;

  $(function () {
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

    $("#example1").DataTable({
      "responsive": true, "lengthChange": false, "autoWidth": false, "order": [],
      "buttons": [
        { extend: "copy", exportOptions: textExportOptions },
        { extend: "csv", exportOptions: textExportOptions },
        { extend: "excel", exportOptions: textExportOptions },
        { extend: "pdf", exportOptions: textExportOptions },
        { extend: "print", exportOptions: printExportOptions },
        "colvis"
      ]
    }).buttons().container().appendTo('#example1_wrapper .col-md-6:eq(0)');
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
  });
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
