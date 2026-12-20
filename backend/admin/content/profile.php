<?php
// The signed-in admin's own details and password.
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  if (!csrf_ok()) {
    flash('Your session expired. Please try again.', 'error');
    go('profile');
  }

  if (($_POST['form'] ?? '') === 'avatar') {
    // The page shrinks the photo and sends it as a data URL; it is checked and re-drawn here.
    [$path, $problem] = save_avatar_from_data_url($_POST['photo'] ?? '');
    if ($problem) {
      $toast_message = $problem;
      $toast_type = 'error';
    } else {
      try {
        $pdo->prepare('UPDATE users SET avatar_path = ?, updated_by = ? WHERE user_id = ?')->execute([$path, current_admin_id(), current_admin_id()]);
      } catch (PDOException $e) {
        remove_avatar_file($path);
        throw $e;
      }
      remove_avatar_file($me['avatar_path']);
      audit($pdo, 'profile.updated', 'user', current_admin_id(), full_name($me), 'Profile photo changed');
      flash('Profile photo updated.');
      go('profile');
    }
  }

  if (($_POST['form'] ?? '') === 'avatar_remove') {
    $pdo->prepare('UPDATE users SET avatar_path = NULL, updated_by = ? WHERE user_id = ?')->execute([current_admin_id(), current_admin_id()]);
    remove_avatar_file($me['avatar_path']);
    audit($pdo, 'profile.updated', 'user', current_admin_id(), full_name($me), 'Profile photo removed');
    flash('Profile photo removed.', 'info');
    go('profile');
  }

  if (($_POST['form'] ?? '') === 'details') {
    $first = trim($_POST['firstname'] ?? '');
    $middle = trim($_POST['middlename'] ?? '');
    $last = trim($_POST['lastname'] ?? '');
    $email = trim($_POST['email'] ?? '');
    $phone = preg_replace('/[\s-]/', '', $_POST['phone'] ?? '');
    $taken = $pdo->prepare('SELECT COUNT(*) FROM users WHERE email = ? AND user_id <> ?');
    $taken->execute([$email, current_admin_id()]);

    if ($first === '' || $last === '' || !valid_email($email) || production_demo_account(['email' => $email])) {
      $toast_message = 'Please fill in your first name, last name and a valid email.';
      $toast_type = 'error';
    } elseif ($phone !== '' && !preg_match('/^09\d{9}$/', $phone)) {
      $toast_message = 'Enter an 11-digit mobile number starting with 09.';
      $toast_type = 'error';
    } elseif ($taken->fetchColumn() > 0) {
      $toast_message = 'Another account already uses that email.';
      $toast_type = 'error';
    } else {
      $toast_message = verified_admin_change($pdo, function ($actor) use ($pdo, $first, $middle, $last, $email, $phone) {
        $pdo->prepare('UPDATE users SET first_name = ?, middle_name = ?, last_name = ?, email = ?, phone_number = ?, updated_by = ? WHERE user_id = ?')
          ->execute([$first, $middle !== '' ? $middle : null, $last, $email, $phone !== '' ? $phone : null, current_admin_id(), current_admin_id()]);
        if ($email !== $actor['email']) revoke_admin_sessions($pdo, current_admin_id());
        audit($pdo, 'profile.updated', 'user', current_admin_id(), "$first $last");
      });
      if ($toast_message === null) {
        $_SESSION['firstname'] = $first;
        $_SESSION['lastname'] = $last;
        flash('Profile updated.');
        go('profile');
      }
      $toast_type = 'error';
    }
  }

  if (($_POST['form'] ?? '') === 'password') {
    $new = $_POST['new_password'] ?? '';
    $confirm = $_POST['confirm_password'] ?? '';
    if (!is_string($new) || $new !== $confirm) {
      $toast_message = "The new passwords don't match.";
    } elseif ($problems = password_problems($new)) {
      $toast_message = 'The new password needs ' . implode(', ', $problems) . '.';
    } else {
      $toast_message = verified_admin_change($pdo, function ($actor) use ($pdo, $new) {
        if (password_verify($new, $actor['password_hash'])) {
          throw new DomainException('Choose a password different from the current one.');
        }
        $pdo->prepare('UPDATE users SET password_hash = ?, must_change_password = 0, updated_by = ? WHERE user_id = ?')
          ->execute([hash_account_password($new), current_admin_id(), current_admin_id()]);
        revoke_admin_sessions($pdo, current_admin_id());
        $pdo->prepare('DELETE FROM remember_tokens WHERE user_id = ?')->execute([current_admin_id()]);
        audit($pdo, 'profile.password_changed', 'user', current_admin_id(), full_name($actor));
      });
      if ($toast_message === null) {
        flash('Password changed.');
        go('profile');
      }
    }
    $toast_type = 'error';
  }
}

if (!$passwordOnly) {
  // Picking a photo: crop it to a centred square, shrink it to 512 px and put it in the form as a data URL.
  $page_script = <<<'JS'
  $(function () {
    var input = document.getElementById('avatar-file');
    var save = document.getElementById('avatar-save');
    $('#avatar-pick').on('click', function () { input.click(); });
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toastr.error('Choose a JPG, PNG or WebP photo.'); input.value = ''; return; }
      var image = new Image();
      var url = URL.createObjectURL(file);
      image.onload = function () {
        var side = Math.min(image.naturalWidth, image.naturalHeight);
        var canvas = document.createElement('canvas');
        canvas.width = canvas.height = Math.min(512, side);
        canvas.getContext('2d').drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
        var data = canvas.toDataURL('image/jpeg', 0.85);
        URL.revokeObjectURL(url);
        document.getElementById('avatar-data').value = data;
        $('#avatar-preview').html('<img class="avatar avatar-xl" alt="Preview of the new photo" src="' + data + '">');
        save.disabled = false;
      };
      image.onerror = function () { URL.revokeObjectURL(url); toastr.error('That photo couldn’t be read. Try another one.'); input.value = ''; };
      image.src = url;
    });
  });
  JS;

  // A form sent back with an error keeps what was typed; otherwise it shows what is saved.
  $sentBack = $_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['form'] ?? '') === 'details' && !empty($toast_message);
  $f = $sentBack
    ? ['first_name' => $first, 'middle_name' => $middle, 'last_name' => $last, 'email' => $email, 'phone_number' => $_POST['phone'] ?? '']
    : $me;

  // The last few sign-ins to this account, so an unfamiliar one is easy to spot.
  $signins = $pdo->prepare("SELECT created_at, ip_address, user_agent FROM audit_logs
    WHERE actor_id = ? AND action = 'auth.login' ORDER BY created_at DESC, log_id DESC LIMIT 5");
  $signins->execute([current_admin_id()]);
  $signins = $signins->fetchAll();
}
?>
<!-- Content Wrapper. Contains page content -->
<div class="app-main">
  <div class="app-content-header">
    <div class="container-fluid">
      <h1 class="m-0">My Profile</h1>
    </div>
  </div>
  <!-- Main content -->
  <div class="app-content">
    <div class="container-fluid">
      <?php if ($_SESSION['must_change_password']): ?>
      <div class="callout callout-warning">
        <h5>Choose your own password</h5>
        <p>Your account was given a temporary password. Set a new one below to continue.</p>
      </div>
      <form method="post" action="logout.php" class="mb-3">
        <?= csrf_field() ?>
        <button type="submit" class="btn btn-outline-secondary">Sign out</button>
      </form>
      <?php endif; ?>
      <div class="row">
        <?php if (!$passwordOnly): ?>
        <div class="col-lg-6">
          <div class="card card-olive">
            <div class="card-header">
              <h3 class="card-title">Profile Photo</h3>
            </div>
            <div class="card-body d-flex align-items-center flex-wrap">
              <span id="avatar-preview" class="me-4 mb-2"><?php echo avatar_html($me, 'avatar-xl'); ?></span>
              <div class="mb-2">
                <form action="" method="post" id="avatar-form" class="mb-2">
                  <?php echo csrf_field(); ?>
                  <input type="hidden" name="form" value="avatar">
                  <input type="hidden" name="photo" id="avatar-data" value="">
                  <input type="file" id="avatar-file" accept="image/jpeg,image/png,image/webp" class="d-none">
                  <button type="button" class="btn btn-outline-secondary btn-sm" id="avatar-pick"><i class="fas fa-camera"></i> Choose a photo</button>
                  <button type="submit" class="btn bg-olive btn-sm" id="avatar-save" disabled>Save photo</button>
                </form>
                <?php if (avatar_url($me['avatar_path'])): ?>
                <form action="" method="post" data-confirm="Remove your profile photo?">
                  <?php echo csrf_field(); ?>
                  <input type="hidden" name="form" value="avatar_remove">
                  <button type="submit" class="btn btn-link btn-sm p-0 text-danger"><i class="far fa-trash-alt"></i> Remove photo</button>
                </form>
                <?php endif; ?>
                <small class="text-muted d-block mt-2">JPG, PNG or WebP. It is cropped to a square.</small>
              </div>
            </div>
          </div>
          <div class="card card-olive">
            <div class="card-header">
              <h3 class="card-title">Personal Information</h3>
            </div>
            <form action="" method="post">
              <?php echo csrf_field(); ?>
              <input type="hidden" name="form" value="details">
              <div class="card-body">
                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label>Username</label>
                    <input type="text" class="form-control form-control-sm" value="<?php echo e($me['username']); ?>" disabled>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label>Role</label>
                    <input type="text" class="form-control form-control-sm" value="<?php echo e(role_label($me['role'])); ?>" disabled>
                  </div>
                </div>
                <div class="row">
                  <div class="col-md-4 mb-3">
                    <label for="firstname">First Name <span class="text-danger">*</span></label>
                    <input type="text" class="form-control form-control-sm" id="firstname" name="firstname" value="<?php echo e($f['first_name']); ?>" required maxlength="100">
                  </div>
                  <div class="col-md-4 mb-3">
                    <label for="middlename">Middle Name</label>
                    <input type="text" class="form-control form-control-sm" id="middlename" name="middlename" value="<?php echo e($f['middle_name']); ?>" maxlength="100">
                  </div>
                  <div class="col-md-4 mb-3">
                    <label for="lastname">Last Name <span class="text-danger">*</span></label>
                    <input type="text" class="form-control form-control-sm" id="lastname" name="lastname" value="<?php echo e($f['last_name']); ?>" required maxlength="100">
                  </div>
                </div>
                <div class="mb-3">
                  <label for="profile-email">Email address <span class="text-danger">*</span></label>
                  <input type="email" class="form-control form-control-sm" id="profile-email" name="email" value="<?php echo e($f['email']); ?>" required maxlength="150">
                </div>
                <div class="mb-0">
                  <label for="phone">Mobile number</label>
                  <input type="tel" class="form-control form-control-sm" id="phone" name="phone" value="<?php echo e($f['phone_number']); ?>" placeholder="09171234567">
                </div>
                <?php current_password_field('verify-profile'); ?>
              </div>
              <div class="card-footer">
                <button type="submit" class="btn bg-olive">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
        <?php endif; ?>
        <div class="col-lg-6">
          <div class="card card-olive">
            <div class="card-header">
              <h3 class="card-title">Change Password</h3>
            </div>
            <form action="" method="post">
              <?php echo csrf_field(); ?>
              <input type="hidden" name="form" value="password">
              <div class="card-body">
                <div class="mb-3">
                  <label for="current_password">Current Password <span class="text-danger">*</span></label>
                  <input type="password" class="form-control form-control-sm" id="current_password" name="current_password" required autocomplete="current-password">
                </div>
                <div class="mb-3">
                  <label for="new_password">New Password <span class="text-danger">*</span></label>
                  <input type="password" class="form-control form-control-sm" id="new_password" name="new_password" required minlength="8" autocomplete="new-password">
                  <small class="text-muted">8 or more characters with an uppercase letter, a lowercase letter, a number and a symbol.</small>
                </div>
                <div class="mb-0">
                  <label for="confirm_password">Confirm New Password <span class="text-danger">*</span></label>
                  <input type="password" class="form-control form-control-sm" id="confirm_password" name="confirm_password" required autocomplete="new-password">
                </div>
              </div>
              <div class="card-footer">
                <button type="submit" class="btn bg-olive">Change Password</button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <?php if (!$passwordOnly): ?>
      <div class="row">
        <div class="col-12">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Recent sign-ins</h3>
            </div>
            <div class="card-body p-0">
              <?php if ($signins): ?>
              <ul class="list-group list-group-flush">
                <?php foreach ($signins as $row): ?>
                <li class="list-group-item">
                  <i class="fas fa-sign-in-alt text-muted me-1"></i>
                  <b><?php echo e(nice_date($row['created_at'], true)); ?></b>
                  <small class="text-muted">· <?php echo e(browser_label($row['user_agent'])); ?> · <?php echo e($row['ip_address'] ?: 'unknown address'); ?></small>
                </li>
                <?php endforeach; ?>
              </ul>
              <?php else: ?>
              <p class="text-muted p-3 mb-0">No sign-ins recorded yet.</p>
              <?php endif; ?>
            </div>
            <div class="card-footer text-muted small">Don’t recognise one? Change your password above, then tell a super admin.</div>
          </div>
        </div>
      </div>
      <?php endif; ?>
    </div>
  </div>
</div>
