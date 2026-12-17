<?php
// Provision the additive table for existing installations before opening a transaction.
function ensure_stays()
{
  static $ready = false;
  if ($ready) return;
  try {
    db()->query('SELECT reservation_id FROM room_stays LIMIT 0');
  } catch (PDOException $error) {
    if ($error->getCode() !== '42S02') throw $error;
    db()->exec("CREATE TABLE IF NOT EXISTS room_stays (
      reservation_id INT PRIMARY KEY,
      current_boarder_id INT NULL UNIQUE,
      moved_in_at DATETIME NULL,
      moved_out_at DATETIME NULL,
      FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id) ON DELETE CASCADE
    ) ENGINE=InnoDB");
  }
  $ready = true;
}

// An approved request with a stay record holds one bed until checkout.
function held_beds($roomId)
{
  $q = db()->prepare('SELECT s.reservation_id FROM room_stays s JOIN reservations v USING (reservation_id)
    WHERE v.room_id = ? AND s.moved_out_at IS NULL FOR UPDATE');
  $q->execute([$roomId]);
  return count($q->fetchAll());
}

function route_change_stay($params)
{
  $user = require_user('landlord');
  $action = body()['action'] ?? null;
  if (!in_array($action, ['move_in', 'move_out', 'no_show'], true)) fail(422, 'Choose a valid stay action.');
  ensure_stays();
  $pdo = db();
  $pdo->beginTransaction();
  $query = $pdo->prepare('SELECT v.*, r.capacity, r.slots_taken, b.name AS listing_name, b.deleted_at FROM reservations v
    JOIN rooms r USING (room_id) JOIN boarding_houses b USING (boarding_house_id)
    JOIN users u ON u.user_id = v.boarder_id
    WHERE v.reservation_id = ? AND b.landlord_id = ? FOR UPDATE');
  $query->execute([(int) $params['id'], $user['user_id']]);
  $v = $query->fetch();
  if (!$v) fail(404, 'Reservation unavailable.');
  $noShowNote = 'Cancelled by the landlord before move-in (no-show).';
  if ($action === 'no_show' && $v['status'] === 'cancelled' && $v['landlord_note'] === $noShowNote) {
    $pdo->commit();
    ok(['reservation' => load_reservations('v.reservation_id = ?', [$v['reservation_id']])[0]]);
  }
  if ($v['status'] !== 'accepted') fail(409, 'Approve the reservation first.');
  $id = $v['reservation_id'];
  $q = $pdo->prepare('SELECT * FROM room_stays WHERE reservation_id = ? FOR UPDATE');
  $q->execute([$id]);
  $stay = $q->fetch();
  $taken = (int) $v['slots_taken'];
  if ($action === 'move_in') {
    if (!empty($stay['moved_out_at']) || $v['deleted_at']) fail(409, 'This stay is closed.');
    if (empty($stay['moved_in_at'])) {
      $other = $pdo->prepare('SELECT reservation_id FROM room_stays WHERE current_boarder_id = ? FOR UPDATE');
      $other->execute([$v['boarder_id']]);
      if ($other->fetchColumn()) fail(409, 'This boarder already has a current room.');
      if (!$stay) {
        // Older approvals may already be included in the manually maintained count.
        $taken = max($taken, held_beds($v['room_id']) + 1);
        if ($taken > $v['capacity']) fail(409, 'All beds already have assigned boarders.');
        $pdo->prepare('INSERT INTO room_stays (reservation_id) VALUES (?)')->execute([$id]);
      }
      $pdo->prepare('UPDATE room_stays SET moved_in_at = NOW(), current_boarder_id = ? WHERE reservation_id = ?')->execute([$v['boarder_id'], $id]);
    }
  } elseif ($action === 'no_show') {
    if (!empty($stay['moved_in_at'])) fail(409, 'This boarder already moved in.');
    if ($stay) {
      $pdo->prepare('DELETE FROM room_stays WHERE reservation_id = ?')->execute([$id]);
      $taken = max(0, $taken - 1);
    }
    $pdo->prepare("UPDATE reservations SET status = 'cancelled', landlord_note = ?, updated_by = ? WHERE reservation_id = ?")
      ->execute([$noShowNote, $user['user_id'], $id]);
    // Keep the alert and bed release atomic. The retry path above skips both.
    notify_about_reservation($v['boarder_id'], 'Reservation cancelled',
      "The landlord cancelled your reservation at {$v['listing_name']} before move-in (no-show). Your bed is no longer reserved.",
      "/boarder/reservations#reservation-$id");
    audit('reservation.no_show', 'reservation', $id, 'Pre-arrival cancellation');
  } else {
    if (empty($stay['moved_in_at'])) fail(409, 'This boarder has not moved in.');
    if (!$stay['moved_out_at']) {
      $pdo->prepare('UPDATE room_stays SET moved_out_at = NOW(), current_boarder_id = NULL WHERE reservation_id = ?')->execute([$id]);
      $taken = max(0, $taken - 1);
    }
  }
  $pdo->prepare('UPDATE rooms SET slots_taken = ? WHERE room_id = ?')->execute([$taken, $v['room_id']]);
  $pdo->commit();
  ok(['reservation' => load_reservations('v.reservation_id = ?', [$id])[0]]);
}
