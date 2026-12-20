<?php
const ADMIN_JSON_RESPONSE = true;
require __DIR__ . '/includes/bootstrap.php';
require_admin_session($pdo, 'photo');
require_once __DIR__ . '/../lib/listing-photo.php';
serve_listing_photo($pdo, $_GET['file'] ?? '', true);
