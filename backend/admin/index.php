<?php
const ADMIN_HTML_PAGE = true;
require_once __DIR__ . '/includes/bootstrap.php';
require_once __DIR__ . '/../api/lib/throttle.php';
$error = '';

if (isset($_SESSION['user_id'])) {
  require_admin_session($pdo, 'login');
  header("Location: dashboard.php?page=dashboard");
  exit;
}

function admin_login(PDO $pdo, string $login, string $password): string
{
  if ($login === '' || $password === '') return 'Please enter both username/email and password.';
  if (!csrf_ok()) return 'Your session expired. Please try again.';

  $stmt = $pdo->prepare(ADMIN_SELECT . ' WHERE u.username = ? OR u.email = ? LIMIT 1');
  $stmt->execute([$login, $login]);
  $user = $stmt->fetch();
  // One budget for the username, email and public sign-in route.
  $identifier = attempt_identifier($user['email'] ?? $user['username'] ?? $login);
  $wait = take_attempt('login', $identifier, $user['user_id'] ?? null, null, $pdo);
  if ($wait) {
    http_response_code(429);
    header("Retry-After: $wait");
    return 'Too many tries. Please wait ' . $wait . ' seconds and try again.';
  }

  // Also verify against a placeholder when the account does not exist.
  $hash = $user['password_hash'] ?? '$2y$10$ATdeEpZfCcYF0BEoYT3V.eeFluE/DF55SncJjt9OB2STt5WRZagge';
  if (!password_verify($password, $hash) || !$user || !$user['is_active'] || $user['deleted_at']
      || !in_array($user['role'], ADMIN_ROLES, true) || production_demo_account($user)) {
    return 'Username or password is incorrect.';
  }
  // Preserve the legacy fixture fingerprint. A concurrent password reset wins.
  if (!is_demo_account($user) && strlen($password) <= 72 && account_needs_rehash($hash)) {
    $newHash = hash_account_password($password);
    $rehash = $pdo->prepare('UPDATE users SET password_hash = ? WHERE user_id = ? AND BINARY password_hash = ?');
    $rehash->execute([$newHash, $user['user_id'], $hash]);
    if (!$rehash->rowCount()) return 'Please sign in again.';
    $user['password_hash'] = $newHash;
  }
  start_admin_session($user);
  $pdo->prepare('UPDATE users SET last_login_at = NOW() WHERE user_id = ?')->execute([$user['user_id']]);
  $pdo->prepare("DELETE FROM login_attempts WHERE kind = 'login' AND identifier = ?")->execute([$identifier]);
  audit($pdo, 'auth.login', 'user', $user['user_id'], full_name($user));
  go('dashboard');
}

$login = is_string($_POST['login_id'] ?? null) ? trim($_POST['login_id']) : '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $error = admin_login($pdo, $login, is_string($_POST['password'] ?? null) ? $_POST['password'] : '');
}
?>
<!DOCTYPE html>
<html lang="en" data-theme="auto">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>RoomEase Admin | Log in</title>
  <link rel="icon" type="image/svg+xml" href="dist/img/roomease-favicon.svg">

  <script src="dist/js/roomease-theme.js?v=4"></script>
  <!-- Font Awesome -->
  <link rel="stylesheet" href="plugins/fontawesome-free/css/all.min.css">
  <!-- Theme style -->
  <link rel="stylesheet" href="dist/css/adminlte.min.css?v=4.10.5">
  <!-- Toastr CSS -->
  <link rel="stylesheet" href="plugins/toastr/toastr.min.css">
  <!-- RoomEase: the logo and accent colour -->
  <link rel="stylesheet" href="dist/css/roomease-admin.css?v=5">
  <link rel="stylesheet" href="dist/css/dashboard-motion.css?v=1">
</head>
<body class="login-page bg-body-tertiary">
<div class="login-box">
  <div class="login-logo">
    <a href="index.php" aria-label="RoomEase Admin, sign in"><span class="re-logo re-logo-lg" role="img" aria-label="RoomEase"></span></a>
  </div>
  <!-- /.login-logo -->
  <div class="card">
    <div class="card-body login-card-body">
      <h1 class="h4 text-center mb-4">Admin sign in</h1>
      <?php if (isset($_GET['timeout'])): ?>
      <div class="alert alert-warning py-2 small"><i class="fas fa-clock"></i> You were signed out after a while without activity. Please sign in again.</div>
      <?php endif; ?>

      <form action="" method="post">
        <?php echo csrf_field(); ?>
        <div class="input-group mb-3">
          <input type="text" name="login_id" class="form-control" aria-label="Username or email" placeholder="Username or email" required autocomplete="username"
                 value="<?= e($login) ?>">
          <span class="input-group-text"><i class="fas fa-user" aria-hidden="true"></i></span>
        </div>
        <div class="input-group mb-3">
          <input type="password" name="password" class="form-control" aria-label="Password" placeholder="Password" required autocomplete="current-password">
          <span class="input-group-text"><i class="fas fa-lock" aria-hidden="true"></i></span>
        </div>
        <div class="row">
          <div class="col-12">
            <button type="submit" class="btn bg-olive w-100">Sign In</button>
          </div>
          <!-- /.col -->
        </div>
      </form>
      <p class="mb-0 mt-3 text-center text-muted small">For admins and super admins only.</p>
    </div>
    <!-- /.login-card-body -->
  </div>
</div>
<!-- /.login-box -->

<!-- jQuery -->
<script src="plugins/jquery/jquery.min.js"></script>
<!-- Bootstrap 5 -->
<script src="plugins/bootstrap/js/bootstrap.bundle.min.js?v=5.3.8"></script>
<!-- AdminLTE App -->
<script src="dist/js/adminlte.min.js?v=4.10.5"></script>
<!-- Toastr JS -->
<script src="plugins/toastr/toastr.min.js"></script>

<!-- Toastr Error Display -->
<?php if (!empty($error)): ?>
<script>
  $(document).ready(function() {
      toastr.options = {
          "closeButton": true,
          "progressBar": true,
          "positionClass": "toast-top-center",
          "timeOut": "5000"
      };
      toastr.error(<?php echo json_encode($error); ?>);
  });
</script>
<?php endif; ?>

</body>
</html>
