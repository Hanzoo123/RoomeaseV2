<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="<?php echo e(csrf_token()); ?>">
  <title>RoomEase Admin</title>
  <link rel="icon" type="image/svg+xml" href="dist/img/roomease-favicon.svg">

  <!-- Font Awesome Icons -->
  <link rel="stylesheet" href="plugins/fontawesome-free/css/all.min.css">
  <!-- Theme style -->
  <link rel="stylesheet" href="dist/css/adminlte.min.css?v=4.10.5">
  <?php if ($hasTables): ?>
  <link rel="stylesheet" href="plugins/datatables-bs5/css/dataTables.bootstrap5.min.css">
  <link rel="stylesheet" href="plugins/datatables-responsive/css/responsive.bootstrap5.min.css">
  <?php endif; ?>
  <?php if ($hasExports): ?>
  <link rel="stylesheet" href="plugins/datatables-buttons/css/buttons.bootstrap5.min.css">
  <?php endif; ?>
  <!-- Toastr CSS -->
  <link rel="stylesheet" href="plugins/toastr/toastr.min.css">
  <!-- RoomEase: accent colours, dark-mode touch-ups, bell, photo -->
  <link rel="stylesheet" href="dist/css/roomease-admin.css?v=6">
  <?php if ($page === "inbox"): ?><link rel="stylesheet" href="dist/css/inbox.css?v=1"><?php endif; ?>
  <?php if ($hasExports && $page !== "inbox"): ?><link rel="stylesheet" href="dist/css/directory.css?v=2"><?php endif; ?>
  <link rel="stylesheet" href="dist/css/dashboard-motion.css?v=1">
  <script src="dist/js/roomease-theme.js?v=4"></script>
</head>
