  <!-- Navbar -->
  <nav class="main-header navbar navbar-expand navbar-white navbar-light">
    <!-- Left navbar links -->
    <ul class="navbar-nav">
      <li class="nav-item">
        <a class="nav-link" data-widget="pushmenu" href="#" role="button"><i class="fas fa-bars"></i></a>
      </li>
    </ul>
    <!-- Right navbar links: what is waiting, and who is signed in -->
    <ul class="navbar-nav ml-auto">
      <li class="nav-item">
        <a class="nav-link" href="dashboard.php?page=listings&amp;status=review" title="Listings waiting for review">
          <i class="fas fa-clipboard-check"></i>
          <?php if ($counts['review'] > 0): ?><span class="badge badge-warning navbar-badge"><?php echo (int) $counts['review']; ?></span><?php endif; ?>
          <span class="sr-only"><?php echo (int) $counts['review']; ?> listings waiting for review</span>
        </a>
      </li>
      <li class="nav-item">
        <a class="nav-link" href="dashboard.php?page=inbox" title="Unread contact messages">
          <i class="far fa-envelope"></i>
          <?php if ($counts['inbox'] > 0): ?><span class="badge badge-danger navbar-badge"><?php echo (int) $counts['inbox']; ?></span><?php endif; ?>
          <span class="sr-only"><?php echo (int) $counts['inbox']; ?> unread messages</span>
        </a>
      </li>
      <li class="nav-item dropdown">
        <a class="nav-link" data-toggle="dropdown" href="#" aria-haspopup="true" aria-expanded="false">
          <i class="far fa-user-circle"></i>
          <span class="d-none d-md-inline ml-1"><?php echo e($_SESSION['firstname'] ?? ''); ?></span>
        </a>
        <div class="dropdown-menu dropdown-menu-right">
          <span class="dropdown-item-text">
            <b><?php echo e(trim(($_SESSION['firstname'] ?? '') . ' ' . ($_SESSION['lastname'] ?? ''))); ?></b><br>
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
