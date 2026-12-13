<?php
// Add an admin or super admin (super admins only). Same form as the template's Add User.
if (!isset ($_SESSION['user_id']) || !is_super_admin()) {
  header("location: dashboard.php?page=forbidden");
  exit;
}

$toast_message='';
$toast_type='';
$added = false;

if ($_SERVER['REQUEST_METHOD']=="POST") {

  $username = trim($_POST['username'] ?? '');
  $email = trim($_POST['email'] ?? '');
  $password = $_POST['password'] ?? '';
  $firstname = trim($_POST['firstname'] ?? '');
  $middlename = trim($_POST['middlename'] ?? '');
  $lastname = trim($_POST['lastname'] ?? '');
  $role = $_POST['role'] ?? '';
  $status = $_POST['status'] ?? '';
  $created_by = $_SESSION['user_id'];
  $problems = password_problems($password);

  if (!csrf_ok()) {
    $toast_message = "Your session expired. Please try again.";
    $toast_type = "error";
  } elseif (!preg_match('/^[A-Za-z0-9._-]{3,30}$/', $username)) {
    $toast_message = "Username: 3 to 30 letters, numbers, dots, dashes or underscores.";
    $toast_type = "error";
  } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL) || $firstname === '' || $lastname === '') {
    $toast_message = "Please fill in a valid email, first name and last name.";
    $toast_type = "error";
  } elseif ($problems) {
    $toast_message = "The password needs " . implode(', ', $problems) . ".";
    $toast_type = "error";
  } elseif (!in_array($role, ADMIN_ROLES, true) || !in_array($status, ['active', 'inactive'], true)) {
    $toast_message = "Choose a role and a status.";
    $toast_type = "error";
  } else {
    $stmt = $pdo->prepare("SELECT count(*) FROM users WHERE username = ? OR email = ?");
    $stmt->execute([$username, $email]);

    if ($stmt->fetchColumn()>0) {
      $toast_message="Error: Username or Email already exist!";
      $toast_type="error";
    } else {
      // Hash password
      $hashed_password = password_hash($password, PASSWORD_DEFAULT);

      // must_change_password: the new admin picks their own password at first sign-in.
      $insert = $pdo->prepare("
        INSERT INTO users (username, email, password_hash, first_name, middle_name, last_name,
          role, is_active, must_change_password, created_by)
        VALUES (:username, :email, :password, :firstname, :middlename, :lastname, :role, :status, 1, :created_by) ");

    try {
      $insert->execute([
        'username' => $username,
        'email' => $email,
        'password' => $hashed_password,
        'firstname' => $firstname,
        'middlename' => $middlename !== '' ? $middlename : null,
        'lastname' => $lastname,
        'role' => $role,
        'status' => $status === 'active' ? 1 : 0,
        'created_by' => $created_by,
      ]);
      audit($pdo, 'admin.created', 'user', (int) $pdo->lastInsertId(), "$firstname $lastname", role_label($role));
      $toast_message = "User added successfully! They will choose a new password at their first sign-in.";
      $toast_type = "success";
      $added = true;
      } catch (PDOException $e) {
      error_log('Admin account update: ' . $e->getMessage());
      $toast_message = 'Could not save this account. Please try again.';
      $toast_type = "error";
      }
    }
  }
}

// What was typed stays in the form when it is sent back with an error (never the password).
// After a successful save the form starts empty again.
$old = function ($field) use ($added) {
  return $added ? '' : e($_POST[$field] ?? '');
};

// The "already taken" check under the username and email boxes.
$page_script = 'var csrfToken = ' . json_encode(csrf_token()) . ';' . <<<'JS'
$(function () {
  var taken = { username: false, email: false };
  var latest = { username: 0, email: 0 };   // only the newest answer for a box is used
  var timers = {};

  function show(field, state) {              // state: 'taken', 'free' or 'none'
    $('#' + field).toggleClass('is-invalid', state === 'taken').toggleClass('is-valid', state === 'free');
    $('#' + field + 'Error').toggleClass('d-none', state !== 'taken');
    taken[field] = state === 'taken';
    $('#submitBtn').prop('disabled', taken.username || taken.email);
  }
  function check(field, looksValid) {
    var value = $.trim($('#' + field).val());
    var ticket = ++latest[field];
    if (!looksValid(value)) { show(field, 'none'); return; }   // too short or not an address yet: nothing to flag
    $.post('check_existence.php', { field: field, value: value, csrf_token: csrfToken }, null, 'json')
      .done(function (data) { if (ticket === latest[field]) show(field, data.exists ? 'taken' : 'free'); })
      .fail(function () { if (ticket === latest[field]) show(field, 'none'); });
  }
  function watch(field, looksValid) {
    $('#' + field).on('input blur', function () {
      clearTimeout(timers[field]);
      timers[field] = setTimeout(function () { check(field, looksValid); }, 250);
    });
  }
  watch('username', function (value) { return /^[A-Za-z0-9._-]{3,30}$/.test(value); });
  watch('email', function (value) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value); });

  // A saved admin clears the form: clear the flags with it, so Submit is never left disabled.
  $('#addUserForm').on('reset', function () {
    latest.username++; latest.email++;
    show('username', 'none'); show('email', 'none');
  });
});
JS;
?>

  <!-- Content Wrapper. Contains page content -->
  <div class="content-wrapper">
    <!-- Content Header (Page header) -->
    <div class="content-header">
      <div class="container-fluid">

      </div><!-- /.container-fluid -->
    </div>
    <!-- /.content-header -->

    <!-- Main content -->
    <div class="content">
      <div class="container-fluid">
        <div class="row">
          <div class="col-lg-8">
            <div class="card card-olive">
            <div class="card-header">
              <h3 class="card-title">Add New Admin</h3>
            </div>

            <form action="" method="post" id="addUserForm">
              <?php echo csrf_field(); ?>
              <div class="card-body">

                <div class="row">
                  <div class="col-md-6 form-group">
                    <label for="username">Username <span class="text-danger">*</span></label>
                    <input type="text" class="form-control form-control-sm" id="username" name="username" placeholder="Enter username" required="" maxlength="30" value="<?php echo $old('username'); ?>" autocomplete="off">
                    <small id="usernameError" class="text-danger d-none">Username is already taken.</small>
                  </div>

                  <div class="col-md-6 form-group">
                    <label for="email">Email address <span class="text-danger">*</span></label>
                    <input type="email" class="form-control form-control-sm" id="email" name="email" placeholder="Enter email" required="" maxlength="150" value="<?php echo $old('email'); ?>" autocomplete="off">
                    <small id="emailError" class="text-danger d-none">Email is already taken.</small>
                  </div>
                </div>

                <div class="row">
                  <div class="col-md-4 form-group">
                    <label for="firstname">First Name <span class="text-danger">*</span></label>
                    <input type="text" class="form-control form-control-sm" id="firstname" name="firstname" required="" maxlength="100" value="<?php echo $old('firstname'); ?>">
                  </div>
                  <div class="col-md-4 form-group">
                    <label for="middlename">Middle Name</label>
                    <input type="text" class="form-control form-control-sm" id="middlename" name="middlename" maxlength="100" value="<?php echo $old('middlename'); ?>">
                  </div>
                  <div class="col-md-4 form-group">
                    <label for="lastname">Last Name <span class="text-danger">*</span></label>
                    <input type="text" class="form-control form-control-sm" id="lastname" name="lastname" required="" maxlength="100" value="<?php echo $old('lastname'); ?>">
                  </div>
                </div>

                <div class="form-group">
                  <label for="password">Temporary Password <span class="text-danger">*</span></label>
                  <input type="password" class="form-control form-control-sm" id="password" name="password" placeholder="Password" required="" minlength="8">
                  <small class="text-muted">8 or more characters with an uppercase letter, a lowercase letter, a number and a symbol. They change it at their first sign-in.</small>
                </div>

                <div class="row">
                  <div class="col-md-6 form-group">
                    <label for="role">Role</label>
                    <select class="form-control form-control-sm" id="role" name="role" required="">
                      <option value="administrator">Admin</option>
                      <option value="super_admin" <?php echo $old('role') === 'super_admin' ? 'selected' : ''; ?>>Super Admin</option>
                    </select>
                  </div>
                  <div class="col-md-6 form-group">
                    <label for="status">Status</label>
                    <select class="form-control form-control-sm" id="status" name="status" required="">
                      <option value="active">Active</option>
                      <option value="inactive" <?php echo $old('status') === 'inactive' ? 'selected' : ''; ?>>Inactive</option>
                    </select>
                  </div>
                </div>

              </div>

              <div class="card-footer">
                <button type="submit" class="btn bg-olive" id="submitBtn">Submit</button>
              </div>
            </form>
          </div>
          </div>
          <!-- /.col-md-6 -->
        </div>
        <!-- /.row -->
      </div><!-- /.container-fluid -->
    </div>
  </div>
  <!-- /.content-wrapper -->
