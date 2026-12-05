  <?php
  // $isDark, $notifications, $adminUser and $counts are set in dashboard.php. The dark/light colour
  // classes below are the server's first guess; roomease-theme.js corrects them for "match my device".
  $bellCount = (int) $notifications['unseen'];
  ?>
  <!-- Navbar -->
  <nav class="main-header navbar navbar-expand <?php echo $isDark ? 'navbar-gray-dark navbar-dark' : 'navbar-white navbar-light'; ?>">
    <!-- Left navbar links -->
    <ul class="navbar-nav">
      <li class="nav-item">
        <a class="nav-link" data-widget="pushmenu" href="#" role="button" aria-label="Show or hide the menu"><i class="fas fa-bars"></i></a>
      </li>
    </ul>
    <!-- Right navbar links: theme, notifications, appearance, and who is signed in -->
    <ul class="navbar-nav ml-auto">
      <li class="nav-item">
        <a class="nav-link theme-toggle" href="#" role="button" data-theme-toggle title="Switch between light and dark" aria-label="Switch between light and dark">
          <i class="fas fa-moon"></i><i class="fas fa-sun"></i>
        </a>
      </li>
      <li class="nav-item dropdown">
        <a class="nav-link" data-toggle="dropdown" href="#" role="button" aria-haspopup="true" aria-expanded="false" title="Notifications" aria-label="Notifications">
          <i class="far fa-bell"></i>
          <?php if ($bellCount > 0): ?><span class="badge badge-danger navbar-badge notif-badge"><?php echo $bellCount > 9 ? '9+' : $bellCount; ?></span><?php endif; ?>
        </a>
        <div class="dropdown-menu dropdown-menu-right notif-menu">
          <div class="notif-head">
            <b>Notifications</b>
            <?php if ($bellCount > 0): ?><button type="button" class="btn btn-link btn-sm p-0" data-notif-read>Mark all as read</button><?php endif; ?>
          </div>
          <?php if ($counts['review'] > 0): ?>
          <a href="dashboard.php?page=listings&amp;status=review" class="notif-summary text-reset">
            <span><i class="fas fa-clipboard-check text-warning mr-2"></i>Listings waiting for review</span>
            <span class="badge badge-warning"><?php echo (int) $counts['review']; ?></span>
          </a>
          <?php endif; ?>
          <?php if ($counts['inbox'] > 0): ?>
          <a href="dashboard.php?page=inbox&amp;show=unread" class="notif-summary text-reset">
            <span><i class="far fa-envelope text-danger mr-2"></i>Unread contact messages</span>
            <span class="badge badge-danger"><?php echo (int) $counts['inbox']; ?></span>
          </a>
          <?php endif; ?>
          <div class="notif-list">
            <?php foreach ($notifications['items'] as $item): $view = notification_view($item); ?>
            <a href="<?php echo e($view['href']); ?>" class="notif-item text-reset<?php echo $item['unseen'] ? ' unseen' : ''; ?>">
              <span class="notif-icon"><i class="<?php echo e($view['icon']); ?>"></i></span>
              <span><?php echo $view['html']; ?><small><?php echo e(time_ago($item['at'])); ?></small></span>
            </a>
            <?php endforeach; ?>
            <?php if (!$notifications['items']): ?>
            <div class="notif-empty"><i class="far fa-bell-slash d-block mb-1"></i>Nothing new in the last <?php echo (int) NOTIFICATION_DAYS; ?> days.</div>
            <?php endif; ?>
          </div>
          <?php if (is_super_admin()): ?><a href="dashboard.php?page=activity" class="dropdown-item notif-foot">See the full activity log</a><?php endif; ?>
        </div>
      </li>
      <li class="nav-item">
        <a class="nav-link" data-widget="control-sidebar" data-slide="true" href="#" role="button" title="Appearance" aria-label="Appearance settings"><i class="fas fa-palette"></i></a>
      </li>
      <li class="nav-item dropdown">
        <a class="nav-link d-flex align-items-center" data-toggle="dropdown" href="#" aria-haspopup="true" aria-expanded="false" aria-label="Account menu">
          <?php echo avatar_html($adminUser, 'avatar-xs'); ?>
          <span class="d-none d-md-inline ml-2"><?php echo e($adminUser['first_name']); ?></span>
        </a>
        <div class="dropdown-menu dropdown-menu-right">
          <span class="dropdown-item-text">
            <b><?php echo e(full_name($adminUser)); ?></b><br>
            <small class="text-muted"><?php echo e(role_label($_SESSION['role'] ?? '')); ?></small>
          </span>
          <div class="dropdown-divider"></div>
          <a href="dashboard.php?page=profile" class="dropdown-item"><i class="fas fa-user-cog mr-2"></i> My Profile</a>
          <button type="submit" form="logout-form" class="dropdown-item"><i class="fas fa-sign-out-alt mr-2"></i> Sign out</button>
        </div>
      </li>
    </ul>
  </nav>
  <!-- Signing out is a form post with the CSRF token (see logout.php); the buttons above and in the sidebar submit it. -->
  <form id="logout-form" method="post" action="logout.php" class="d-none"><?php echo csrf_field(); ?></form>
  <!-- /.navbar -->
