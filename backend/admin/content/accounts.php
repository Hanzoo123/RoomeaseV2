<?php
require_once __DIR__ . '/../includes/reason_modal.php';
require_once __DIR__ . '/../includes/account_actions.php';

$filters = [
  'all' => ['All', "u.role IN ('boarder', 'landlord')"],
  'boarder' => ['Boarders', "u.role = 'boarder'"],
  'landlord' => ['Landlords', "u.role = 'landlord'"],
  'inactive' => ['Deactivated', "u.role IN ('boarder', 'landlord') AND u.is_active = 0"],
];
$filter = isset($filters[$_GET['filter'] ?? '']) ? $_GET['filter'] : 'all';
$tabCounts = $pdo->query("SELECT COUNT(*) AS `all`, SUM(role = 'boarder') AS boarder, SUM(role = 'landlord') AS landlord, SUM(is_active = 0) AS inactive
  FROM users WHERE role IN ('boarder', 'landlord') AND deleted_at IS NULL")->fetch();

$accounts = $pdo->query("SELECT u.*,
    (SELECT COUNT(*) FROM boarding_houses b WHERE b.landlord_id = u.user_id) AS listings,
    (SELECT COUNT(*) FROM reservations r WHERE r.boarder_id = u.user_id) AS requests
  FROM users u
  WHERE {$filters[$filter][1]} AND u.deleted_at IS NULL
  ORDER BY u.created_at DESC")->fetchAll();
?>
  <!-- Content Wrapper. Contains page content -->
  <div class="app-main directory">
    <!-- Content Header (Page header) -->
    <div class="app-content-header">
      <div class="container-fluid">
        <h1 class="m-0">Boarders &amp; Landlords</h1>
        <p class="text-muted mb-0 mt-1">Find a boarder or landlord and manage their account access.</p>
      </div><!-- /.container-fluid -->
    </div>
    <!-- /.app-content-header -->

    <!-- Main content -->
    <div class="app-content">
      <div class="container-fluid">
        <div class="row">
          <div class="col-lg-12">

            <div class="card directory-card">
              <div class="card-header directory-tabs">
                <ul class="nav">
                  <?php foreach ($filters as $key => [$label]): ?>
                  <li class="nav-item">
                    <a class="nav-link <?php echo $key === $filter ? 'active' : ''; ?>" href="dashboard.php?page=accounts&filter=<?php echo $key; ?>">
                      <?php echo e($label); ?> <span class="badge text-bg-light"><?php echo (int) $tabCounts[$key]; ?></span>
                    </a>
                  </li>
                  <?php endforeach; ?>
                </ul>
              </div>
              <!-- /.card-header -->
              <div class="card-body">
                <table id="example1" class="table table-hover">
                  <thead>
                  <tr>
                    <th data-priority="1">Name</th>
                    <th class="min-tablet-l">Email</th>
                    <th class="min-desktop">Phone</th>
                    <th class="min-tablet-p">Role</th>
                    <th class="min-tablet-l">Joined</th>
                    <th class="min-tablet-l">Activity</th>
                    <th class="min-mobile-l">Status</th>
                    <th class="no-export" data-priority="2">Action</th>
                  </tr>
                  </thead>
                  <tbody>
                    <?php foreach ($accounts as $b):?>
                  <tr>
                    <td><span class="directory-person" data-initials="<?php echo e(initials($b)); ?>"><?php echo e(trim($b['first_name'].' '.$b['last_name'])); ?></span></td>
                    <td><?php echo htmlspecialchars($b['email']);?></td>
                    <td><?php echo e($b['phone_number'] ?: '—');?></td>
                    <td class="text-capitalize"><?php echo htmlspecialchars($b['role']);?></td>
                    <td data-order="<?php echo e($b['created_at']); ?>"><?php echo e(nice_date($b['created_at'])); ?></td>
                    <td><?php
                      $landlord = $b['role'] === 'landlord';
                      $count = (int) ($landlord ? $b['listings'] : $b['requests']);
                      echo $count . ($landlord ? ' listing' : ' request') . ($count === 1 ? '' : 's');
                    ?></td>
                    <td>
                      <?php if($b['is_active']):?>
                        <span class="badge text-bg-success">Active</span>
                      <?php else:?>
                        <span class="badge text-bg-danger">Inactive</span>
                      <?php endif;?>
                    </td>
                    <td>
                      <div class="directory-actions dropdown">
                        <a class="btn directory-view" href="dashboard.php?page=view_account&amp;id=<?php echo (int) $b['user_id']; ?>" aria-label="View <?php echo e(full_name($b)); ?>">View</a>
                        <button class="btn" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Actions for <?php echo e(full_name($b)); ?>"><i class="fas fa-ellipsis-h"></i></button>
                        <div class="dropdown-menu dropdown-menu-end">
                          <?php echo account_buttons($b); ?>
                        </div>
                      </div>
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
<?php account_reason_modal(); ?>
