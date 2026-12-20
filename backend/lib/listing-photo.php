<?php
// A listing photo must still belong to a property the requester may view.
// The same file policy applies to both the React app and the review panel.
function serve_listing_photo(PDO $pdo, $file, bool $reviewer = false): void
{
  header('Cache-Control: private, no-store');
  header('X-Content-Type-Options: nosniff');
  if (is_string($file) && preg_match('/^[a-f0-9]{32}\.jpg$/D', $file)) {
    $path = 'uploads/listings/' . $file;
    $query = $pdo->prepare('SELECT b.landlord_id, b.moderation_status, b.deleted_at,
        u.is_active, u.deleted_at AS inactive, u.role
      FROM images i JOIN boarding_houses b ON i.boarding_house_id = b.boarding_house_id
      JOIN users u ON b.landlord_id = u.user_id WHERE i.image_path = ?');
    $query->execute([$path]);
    $row = $query->fetch();
    $public = $row && !$row['deleted_at'] && $row['moderation_status'] === 'approved'
      && $row['is_active'] && !$row['inactive'] && $row['role'] === 'landlord';
    if ($row && ($reviewer || $public || (int) (current_user()['user_id'] ?? 0) === (int) $row['landlord_id'])) {
      $source = __DIR__ . '/../' . $path;
      if (is_file($source) && is_readable($source)) {
        if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
        header('Content-Type: image/jpeg');
        readfile($source);
        exit;
      }
    }
  }
  http_response_code(404);
  exit;
}
