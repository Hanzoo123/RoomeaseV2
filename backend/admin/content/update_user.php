<?php
// Change an admin's role, status or password (super admins only). Same form as the template's Update User.
if (!isset ($_SESSION['user_id']) || !is_super_admin()) {
  header("location: dashboard.php?page=forbidden");
  exit;
}

$toast_message='';
$toast_type='';

if (!isset($_GET['id']) || empty ($_GET['id'])) {
  header ("Location: dashboard.php?page=view_users");
  exit;
}

$target_user_id = (int) $_GET['id'];

$stmt = $pdo->prepare("SELECT * FROM users WHERE user_id = :id AND role IN ('super_admin', 'administrator') AND deleted_at IS NULL LIMIT 1");
$stmt->execute(['id' => $target_user_id]);
$target_user = $stmt->fetch(PDO:: FETCH_ASSOC);

if (!$target_user) {
  require __DIR__ . '/404.php';
  return;
}
if ($target_user_id === current_admin_id()) go('profile');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $role = $_POST['role'] ?? '';
  $status = $_POST['status'] ?? '';
  $password = $_POST['password'] ?? '';
  $toast_type = 'error';
  if (!in_array($role, ADMIN_ROLES, true) || !in_array($status, ['active', 'inactive'], true)) {
    $toast_message = 'Choose a role and a status.';
  } elseif (!is_string($password)) {
    $toast_message = 'Enter a valid password.';
  } elseif ($password !== '' && ($problems = password_problems($password))) {
    $toast_message = 'The new password needs ' . implode(', ', $problems) . '.';
  } else {
    $toast_message = verified_admin_change($pdo, function ($actor, $supers) use ($pdo, $target_user_id, $role, $status, $password) {
      $query = $pdo->prepare("SELECT * FROM users WHERE user_id = ? AND role IN ('super_admin', 'administrator')
        AND deleted_at IS NULL FOR UPDATE");
      $query->execute([$target_user_id]);
      $target = $query->fetch();
      if (!$target) throw new DomainException('That admin account is unavailable.');

      $active = $status === 'active';
      $wasSuper = $target['role'] === 'super_admin' && $target['is_active'];
      if ($wasSuper && ($role !== 'super_admin' || !$active) && count($supers) < 2) {
        throw new DomainException('This is the last active super admin. Make someone else a super admin first.');
      }
      $changed = $role !== $target['role'] || $active !== (bool) $target['is_active'];
      if (!$changed && $password === '') return;
      $pdo->prepare('UPDATE users SET role = ?, is_active = ?, password_hash = ?, must_change_password = ?, updated_by = ?
        WHERE user_id = ?')->execute([$role, (int) $active,
          $password === '' ? $target['password_hash'] : hash_account_password($password),
          $password === '' ? $target['must_change_password'] : 1, $actor['user_id'], $target_user_id]);
      revoke_admin_sessions($pdo, $target_user_id);
      if ($password !== '') audit($pdo, 'admin.password_reset', 'user', $target_user_id, full_name($target));
      if ($changed) audit($pdo, 'admin.updated', 'user', $target_user_id, full_name($target), role_label($role) . ', ' . $status);
    }, true);
    if ($toast_message === null) {
      flash('User updated successfully!');
      go('update_user', ['id' => $target_user_id]);
    }
  }
}
?>

<!-- Content Wrapper. Contains page content -->
<div class="app-main">
  <div class="app-content-header">
    <div class="container-fluid">
      <div class="row mb-2">
        <div class="col-sm-6">
        </div>
      </div>
    </div>
  </div>
  <!-- Main content -->
  <div class="app-content">
    <div class="container-fluid">
      <div class="row">
        <div class="col-lg-8">
          <div class="card card-olive">
            <div class="card-header">
              <h3 class="card-title">Update User Access</h3>
            </div>
            <form action="" method="post">
              <?php echo csrf_field(); ?>
              <div class="card-body">
                <div class="mb-3">
                  <label>Full Name</label>
                  <input type="text" class="form-control form-control-sm" value="<?php echo htmlspecialchars(trim($target_user['first_name'] . ' ' . ($target_user['middle_name'] ?? '') . ' ' . $target_user['last_name'])); ?>" disabled>
                </div>

                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label>Username</label>
                    <input type="text" class="form-control form-control-sm" value="<?php echo htmlspecialchars($target_user['username'] ?? ''); ?>" disabled>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label>Email</label>
                    <input type="text" class="form-control form-control-sm" value="<?php echo htmlspecialchars($target_user['email'] ?? ''); ?>" disabled>
                  </div>
                </div>

                <hr>
                <!-- Editable Fields -->
                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label for="role">Role <span class="text-danger">*</span></label>
                    <select class="form-select form-select-sm" name="role" id="role" required>
                      <option value="administrator" <?php echo ($target_user['role'] === 'administrator') ? 'selected' : ''; ?>>Admin</option>
                      <option value="super_admin" <?php echo ($target_user['role'] === 'super_admin') ? 'selected' : ''; ?>>Super Admin</option>
                    </select>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label for="status">Status <span class="text-danger">*</span></label>
                    <select class="form-select form-select-sm" name="status" id="status" required>
                      <option value="active" <?php echo $target_user['is_active'] ? 'selected' : ''; ?>>Active</option>
                      <option value="inactive" <?php echo !$target_user['is_active'] ? 'selected' : ''; ?>>Inactive</option>
                    </select>
                  </div>
                </div>

                <div class="mb-3">
                  <label for="password">New Password</label>
                  <input type="password" class="form-control form-control-sm" id="password" name="password" placeholder="Leave blank to keep current password" minlength="8" autocomplete="new-password">
                  <small class="text-muted">Only fill this out if you need to reset the user's password. They will be asked to choose their own at the next sign-in.</small>
                </div>

                <?php current_password_field('verify-admin-update'); ?>
              </div>

              <div class="card-footer">
                <button type="submit" class="btn bg-olive">Save Changes</button>
                <a href="dashboard.php?page=view_users" class="btn text-bg-warning float-end">Cancel</a>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
