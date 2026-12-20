<?php
// Admin accounts (super admins only). Same page as the template's View Users.
$stmt = $pdo->query("SELECT user_id, username, email, first_name, last_name, role, is_active, last_login_at FROM users
    WHERE role IN ('super_admin', 'administrator') AND deleted_at IS NULL ORDER BY created_at DESC");
$users = $stmt->fetchAll(PDO::FETCH_ASSOC);
?>
  <!-- Content Wrapper. Contains page content -->
  <div class="app-main directory">
    <!-- Content Header (Page header) -->
    <div class="app-content-header">
      <div class="container-fluid d-flex flex-wrap align-items-center gap-2">
        <div class="me-auto"><h1 class="m-0">Admin Accounts</h1>
        <p class="text-muted mb-0 mt-1">Manage administrator access and check recent sign-ins.</p></div>
        <a href="dashboard.php?page=add_user" class="btn bg-olive"><i class="fas fa-user-plus me-1"></i> Add admin</a>
      </div><!-- /.container-fluid -->
    </div>
    <!-- /.app-content-header -->

    <!-- Main content -->
    <div class="app-content">
      <div class="container-fluid">
        <div class="row">
          <div class="col-lg-12">

<div class="card directory-card">
              <div class="card-body">
                <table id="example1" class="table table-hover">
                  <thead>
                  <tr>
                    <th data-priority="1">Name</th>
                    <th class="min-tablet-l">Username</th>
                    <th class="min-tablet-l">Email</th>
                    <th class="min-tablet-p">Role</th>
                    <th class="min-tablet-l">Last sign-in</th>
                    <th class="min-mobile-l">Status</th>
                    <th class="no-export" data-priority="2">Action</th>
                  </tr>
                  </thead>
                  <tbody>
                    <?php foreach ($users as $b):?>
                  <tr>
                    <td><span class="directory-person" data-initials="<?php echo e(initials($b)); ?>"><?php echo e(trim($b['first_name'].' '.$b['last_name'])); ?></span><?php echo $b['user_id'] == current_admin_id() ? ' <small class="text-muted">(you)</small>' : ''; ?></td>
                    <td><?php echo htmlspecialchars($b['username'] ?? '');?></td>
                    <td><?php echo htmlspecialchars($b['email'] ?? '');?></td>
                    <td><?php echo e(role_label($b['role']));?></td>
                    <td data-order="<?php echo e($b['last_login_at']); ?>"><?php echo e(time_ago($b['last_login_at'])); ?></td>
                    <td>
                      <?php if($b['is_active']):?>
                        <span class="badge text-bg-success">Active</span>
                      <?php else:?>
                        <span class="badge text-bg-danger">Inactive</span>
                      <?php endif;?>
                    </td>
                    <td>
                      <a class="btn directory-view" href="dashboard.php?page=<?= $b['user_id'] == current_admin_id() ? 'profile' : 'update_user&amp;id=' . (int) $b['user_id'] ?>"><i
                        class="fas fa-edit"></i> Edit</a>
                    </td>
                  </tr>
                  <?php endforeach;?>
                  </tbody>
                </table>
              </div>
              <!-- /.card-body -->
            </div>
            <!-- /.card -->
          </div>
          <!-- /.col-md-6 -->
        </div>
        <!-- /.row -->
      </div><!-- /.container-fluid -->
    </div>
    <!-- /.content -->
  </div>
  <!-- /.app-main -->
