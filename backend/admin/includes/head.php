<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="<?php echo e(csrf_token()); ?>">
  <title>RoomEase Admin</title>
  <link rel="icon" type="image/svg+xml" href="dist/img/roomease-favicon.svg">

  <!-- Google Font: Source Sans Pro -->
  <link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Source+Sans+Pro:300,400,400i,700&display=fallback">
  <!-- Font Awesome Icons -->
  <link rel="stylesheet" href="plugins/fontawesome-free/css/all.min.css">
  <!-- Theme style -->
  <link rel="stylesheet" href="dist/css/adminlte.min.css">
  <!-- DataTables -->
  <link rel="stylesheet" href="plugins/datatables-bs4/css/dataTables.bootstrap4.min.css">
  <link rel="stylesheet" href="plugins/datatables-responsive/css/responsive.bootstrap4.min.css">
  <link rel="stylesheet" href="plugins/datatables-buttons/css/buttons.bootstrap4.min.css">
  <!-- Toastr CSS -->
  <link rel="stylesheet" href="plugins/toastr/toastr.min.css">
  <!-- RoomEase: accent colours, dark-mode touch-ups, bell, photo -->
  <link rel="stylesheet" href="dist/css/roomease-admin.css">
  <script src="dist/js/roomease-theme.js"></script>
  <style>
    /* The top bar is fixed, so toasts start below it instead of covering its buttons. */
    #toast-container.toast-top-right { top: 70px; }
  </style>
</head>
