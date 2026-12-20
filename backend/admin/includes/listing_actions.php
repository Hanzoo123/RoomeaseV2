<?php
// Approve, send back (with a reason), remove (with a reason) or restore a listing.
// Included by the listings table and the listing page; runs only on POST.
//
// Each action only works from the states its button is shown in (see listing_buttons.php).
// A page left open, a double click or a second admin can send an action for a listing that
// has changed since, so the state is checked again here, and the UPDATE itself repeats the
// check. Without it a stale "Approve" would tell the landlord a removed listing is live, and
// a stale "Send back" would pull a live listing off the site.
require_once __DIR__ . '/../../lib/emails.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['listing_action'])) {
  $back = return_to('listings');
  if (!csrf_ok()) {
    flash('Your session expired. Please try again.', 'error');
    go($back['page'], $back['params']);
  }

  $id = (int) ($_POST['id'] ?? 0);
  $action = $_POST['listing_action'];
  $reason = trim($_POST['reason'] ?? '');
  $stmt = $pdo->prepare('SELECT * FROM boarding_houses WHERE boarding_house_id = ?');
  $stmt->execute([$id]);
  $listing = $stmt->fetch();

  // The states (review, live, changes, removed) each action may start from.
  $startsFrom = [
    'approve' => ['review', 'changes'],
    'reject' => ['review'],
    'remove' => ['review', 'live', 'changes'],
    'restore' => ['removed'],
  ];
  $state = $listing ? listing_status($listing) : null;

  if (!$listing) {
    flash('That listing no longer exists.', 'error');
  } elseif (!isset($startsFrom[$action])) {
    flash('Unknown action.', 'error');
  } elseif (!in_array($state['key'], $startsFrom[$action], true)) {
    flash($listing['name'] . ' is now “' . $state['label'] . '”, so nothing was changed. The page may have been out of date.', 'warning');
  } elseif (in_array($action, ['reject', 'remove'], true) && mb_strlen($reason) < 10) {
    flash('Write at least a short sentence, so the landlord knows what to fix.', 'error');
  } else {
    $admin = current_admin_id();
    $name = $listing['name'];
    $link = '/landlord/listings/' . $id;
    $reason = mb_substr($reason, 0, 500);
    $message = null;

    // Update, log and notify together: either all of it happens or none of it.
    try {
      $pdo->beginTransaction();
      switch ($action) {
        case 'approve':
          // Lock the same property first, then read the exact version that was reviewed.
          $lock = $pdo->prepare('SELECT boarding_house_id FROM boarding_houses WHERE boarding_house_id = ? FOR UPDATE');
          $lock->execute([$id]);
          $version = $pdo->prepare('SELECT setting_value FROM site_settings WHERE setting_key = ? FOR UPDATE');
          $version->execute(['review_version_' . $id]);
          if (($_POST['review_version'] ?? null) !== ($version->fetchColumn() ?: 'initial')) break;
          $update = $pdo->prepare("UPDATE boarding_houses SET moderation_status = 'approved', rejection_reason = NULL, moderated_at = NOW(), moderated_by = ?, updated_by = ?
            WHERE boarding_house_id = ? AND deleted_at IS NULL AND moderation_status <> 'approved'");
          $update->execute([$admin, $admin, $id]);
          if ($update->rowCount()) {
            audit($pdo, 'listing.approved', 'listing', $id, $name);
            notify($pdo, $listing['landlord_id'], 'Listing approved', "$name is now live. Boarders can find it, save it and request a room.", $link);
            $message = ["$name is now live.", 'success'];
          }
          break;
        case 'reject':
          $update = $pdo->prepare("UPDATE boarding_houses SET moderation_status = 'rejected', rejection_reason = ?, moderated_at = NOW(), moderated_by = ?, updated_by = ?
            WHERE boarding_house_id = ? AND deleted_at IS NULL AND moderation_status = 'pending'");
          $update->execute([$reason, $admin, $admin, $id]);
          if ($update->rowCount()) {
            audit($pdo, 'listing.rejected', 'listing', $id, $name, $reason);
            notify($pdo, $listing['landlord_id'], 'Listing needs changes', "$name: $reason", $link);
            $message = ["$name was sent back to the landlord.", 'info'];
          }
          break;
        case 'remove':
          $update = $pdo->prepare('UPDATE boarding_houses SET deleted_at = NOW(), deleted_by = ?, removal_reason = ?, updated_by = ? WHERE boarding_house_id = ? AND deleted_at IS NULL');
          $update->execute([$admin, $reason, $admin, $id]);
          if ($update->rowCount()) {
            audit($pdo, 'listing.removed', 'listing', $id, $name, $reason);
            notify($pdo, $listing['landlord_id'], 'Listing removed', "$name was removed by an administrator: $reason", $link);
            $message = ["$name was removed from the site. It can be restored later.", 'info'];
          }
          break;
        case 'restore':
          $update = $pdo->prepare('UPDATE boarding_houses SET deleted_at = NULL, deleted_by = NULL, removal_reason = NULL, updated_by = ? WHERE boarding_house_id = ? AND deleted_at IS NOT NULL');
          $update->execute([$admin, $id]);
          if ($update->rowCount()) {
            audit($pdo, 'listing.restored', 'listing', $id, $name);
            notify($pdo, $listing['landlord_id'], 'Listing restored', "$name is back on RoomEase.", $link);
            $message = ["$name was restored.", 'success'];
          }
          break;
      }
      $pdo->commit();
    } catch (Throwable $e) {
      if ($pdo->inTransaction()) $pdo->rollBack();
      error_log('Listing action failed: ' . $e->getMessage());
      flash('Something went wrong, so nothing was changed. Please try again.', 'error');
      go($back['page'], $back['params']);
    }

    if ($message === null) {
      flash("$name was just changed by someone else, so nothing was changed here.", 'warning');
    } else {
      // Email once the decision is committed, so delivery failures leave it intact.
      try {
        if (email_listing_decision($pdo, $id, $action, $reason) === true) $message[0] .= ' The landlord was emailed.';
      } catch (Throwable $e) {
        error_log('Listing decision email failed: ' . $e->getMessage());
      }
      flash($message[0], $message[1]);
    }
  }
  go($back['page'], $back['params']);
}
