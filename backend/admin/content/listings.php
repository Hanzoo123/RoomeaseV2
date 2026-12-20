<?php
require_once __DIR__ . '/../includes/listing_actions.php';
require_once __DIR__ . '/../includes/listing_buttons.php';
require_once __DIR__ . '/../includes/reason_modal.php';

$filters = [
  'review' => ['In review', "b.moderation_status = 'pending' AND b.deleted_at IS NULL"],
  'live' => ['Live', "b.moderation_status = 'approved' AND b.deleted_at IS NULL"],
  'changes' => ['Needs changes', "b.moderation_status = 'rejected' AND b.deleted_at IS NULL"],
  'removed' => ['Removed', 'b.deleted_at IS NOT NULL'],
  'all' => ['All', '1 = 1'],
];
$status = isset($filters[$_GET['status'] ?? '']) ? $_GET['status'] : 'review';

$tabCounts = $pdo->query("SELECT
    SUM(moderation_status = 'pending' AND deleted_at IS NULL) AS review,
    SUM(moderation_status = 'approved' AND deleted_at IS NULL) AS live,
    SUM(moderation_status = 'rejected' AND deleted_at IS NULL) AS changes,
    SUM(deleted_at IS NOT NULL) AS removed,
    COUNT(*) AS `all`
  FROM boarding_houses")->fetch();

// The review queue is oldest first; the other lists show the newest first.
$order = $status === 'review' ? 'ASC' : 'DESC';
$listings = $pdo->query("SELECT b.*, COALESCE((SELECT setting_value FROM site_settings
      WHERE setting_key = CONCAT('review_version_', b.boarding_house_id)), 'initial') AS review_version,
    u.first_name, u.last_name,
    MIN(r.monthly_rent) AS rent_min, MAX(r.monthly_rent) AS rent_max,
    COUNT(r.room_id) AS rooms_total,
    SUM(r.is_open = 1 AND r.slots_taken < r.capacity) AS rooms_open
  FROM boarding_houses b
  JOIN users u ON u.user_id = b.landlord_id
  LEFT JOIN rooms r ON r.boarding_house_id = b.boarding_house_id
  WHERE {$filters[$status][1]}
  GROUP BY b.boarding_house_id
  ORDER BY COALESCE(b.submitted_at, b.created_at) $order")->fetchAll();
?>
  <!-- Content Wrapper. Contains page content -->
  <div class="app-main directory">
    <!-- Content Header (Page header) -->
    <div class="app-content-header">
      <div class="container-fluid">
        <h1 class="m-0">Listings</h1>
        <p class="text-muted mb-0 mt-1">Review submissions and manage published boarding houses.</p>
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
                    <a class="nav-link <?php echo $key === $status ? 'active' : ''; ?>" href="dashboard.php?page=listings&status=<?php echo $key; ?>">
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
                    <th data-priority="1">Boarding house</th>
                    <th>Landlord</th>
                    <th>Area</th>
                    <th data-priority="4">Monthly rent</th>
                    <th data-priority="5">Rooms open</th>
                    <th>Submitted</th>
                    <th data-priority="3">Status</th>
                    <th class="no-export" data-priority="2">Action</th>
                  </tr>
                  </thead>
                  <tbody>
                    <?php foreach ($listings as $b): $state = listing_status($b); ?>
                  <tr>
                    <td><a class="directory-house" href="dashboard.php?page=view_listing&id=<?php echo (int) $b['boarding_house_id']; ?>"><?php echo e($b['name']); ?></a></td>
                    <td><?php echo e(full_name($b)); ?></td>
                    <td><?php echo e($b['area']); ?></td>
                    <td data-order="<?php echo (float) $b['rent_min']; ?>">
                      <?php echo $b['rent_min'] === null ? '—' : peso($b['rent_min']) . ($b['rent_max'] != $b['rent_min'] ? ' – ' . peso($b['rent_max']) : ''); ?>
                    </td>
                    <td><?php echo (int) $b['rooms_open']; ?> of <?php echo (int) $b['rooms_total']; ?></td>
                    <td data-order="<?php echo e($b['submitted_at'] ?? $b['created_at']); ?>"><?php echo e(nice_date($b['submitted_at'] ?? $b['created_at'])); ?></td>
                    <td>
                      <span class="badge <?php echo $state['badge']; ?>"><?php echo e($state['label']); ?></span>
                      <?php if ($state['key'] === 'changes' && $b['rejection_reason']): ?>
                        <br><small class="text-muted"><?php echo e($b['rejection_reason']); ?></small>
                      <?php elseif ($state['key'] === 'removed' && $b['removal_reason']): ?>
                        <br><small class="text-muted"><?php echo e($b['removal_reason']); ?></small>
                      <?php endif; ?>
                    </td>
                    <td>
                      <div class="directory-actions dropdown">
                        <a class="btn directory-view" href="dashboard.php?page=view_listing&amp;id=<?php echo (int) $b['boarding_house_id']; ?>" aria-label="View <?php echo e($b['name']); ?>">View</a>
                        <button class="btn" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Actions for <?php echo e($b['name']); ?>"><i class="fas fa-ellipsis-h"></i></button>
                        <div class="dropdown-menu dropdown-menu-end">
                          <?php echo listing_buttons($b); ?>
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
<?php listing_reason_modals(); ?>
