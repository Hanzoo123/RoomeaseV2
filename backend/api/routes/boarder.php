<?php
// What a boarder does with listings: save them, request a room, cancel a request, and review
// a place they stayed in. Landlords answer requests and reviews in routes/landlord.php.

const MAX_PENDING_REQUESTS = 5;
const REVIEW_MIN = 10;
const REVIEW_MAX = 1000;

// ---------- Favorites ----------

// GET /favorites: the ids of the listings the boarder saved, newest first.
function route_favorites()
{
  $user = require_user('boarder');
  ok(['ids' => favorite_ids($user['user_id'])]);
}

// PUT /favorites/{id}: saves a listing (saving it twice is fine).
function route_add_favorite($params)
{
  $user = require_user('boarder');
  $id = public_listing_id_or_404($params['id']);
  db()->prepare('INSERT IGNORE INTO favorites (user_id, boarding_house_id) VALUES (?, ?)')->execute([$user['user_id'], $id]);
  ok(['ids' => favorite_ids($user['user_id'])]);
}

// DELETE /favorites/{id}
function route_remove_favorite($params)
{
  $user = require_user('boarder');
  db()->prepare('DELETE FROM favorites WHERE user_id = ? AND boarding_house_id = ?')->execute([$user['user_id'], (int) $params['id']]);
  ok(['ids' => favorite_ids($user['user_id'])]);
}

function favorite_ids($userId)
{
  $stmt = db()->prepare('SELECT boarding_house_id FROM favorites WHERE user_id = ? ORDER BY created_at DESC, favorite_id DESC');
  $stmt->execute([$userId]);
  return array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));
}

// ---------- Reservations ----------

// Provision before opening the transaction, as CREATE TABLE can implicitly commit it.
// Never backfill an old reservation with today's advertised price.
function ensure_reservation_terms()
{
  static $ready = false;
  if ($ready) return;
  try {
    db()->query('SELECT reservation_id FROM reservation_terms LIMIT 0');
  } catch (PDOException $error) {
    if ($error->getCode() !== '42S02') throw $error;
    db()->exec('CREATE TABLE IF NOT EXISTS reservation_terms (
      reservation_id INT PRIMARY KEY,
      monthly_rent DECIMAL(10,2) NOT NULL,
      move_in_advance DECIMAL(8,2) DEFAULT NULL,
      move_in_deposit DECIMAL(8,2) DEFAULT NULL,
      move_in_fees DECIMAL(8,2) DEFAULT NULL,
      FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id) ON DELETE CASCADE
    ) ENGINE=InnoDB');
  }
  $ready = true;
}

// Match the public room representation. Zero is a known charge and null is unknown.
function matches_room_terms($body, $room)
{
  if (($body['expectedRent'] ?? null) !== (int) round($room['monthly_rent'])) return false;
  $costs = $body['expectedMoveInCosts'] ?? null;
  if (!is_array($costs)) return false;
  foreach (public_room_move_in_costs($room) as $key => $amount) {
    if (!array_key_exists($key, $costs)) return false;
    $expected = $costs[$key];
    if (is_int($expected)) $expected = (float) $expected;
    if ($expected !== $amount) return false;
  }
  return true;
}

// GET /reservations: the boarder's requests, newest first.
function route_my_reservations()
{
  $user = require_user('boarder');
  $reservations = load_reservations('v.boarder_id = ?', [$user['user_id']]);
  $photos = db()->prepare("SELECT i.room_id, i.image_path FROM images i WHERE EXISTS
    (SELECT 1 FROM reservations v WHERE v.room_id = i.room_id AND v.status = 'accepted' AND v.boarder_id = ?)
    ORDER BY i.is_primary DESC, i.image_id");
  $photos->execute([$user['user_id']]);
  $gallery = [];
  foreach ($photos as $photo) $gallery[$photo['room_id']][] = $photo['image_path'];

  $peers = db()->prepare('SELECT mine.reservation_id, u.user_id, u.first_name, u.last_name, u.avatar_path
    FROM room_stays mine JOIN reservations a ON a.reservation_id = mine.reservation_id
    JOIN reservations b ON b.room_id = a.room_id AND b.boarder_id <> a.boarder_id
    JOIN room_stays peer ON peer.reservation_id = b.reservation_id
    JOIN users u ON u.user_id = peer.current_boarder_id
    WHERE mine.current_boarder_id = ? ORDER BY u.first_name, u.last_name');
  $peers->execute([$user['user_id']]);
  $roommates = [];
  foreach ($peers as $peer) $roommates[$peer['reservation_id']][] = ['id' => (int) $peer['user_id'],
    'name' => trim($peer['first_name'] . ' ' . $peer['last_name']), 'avatarPath' => $peer['avatar_path']];
  foreach ($reservations as &$reservation) {
    if ($reservation['status'] !== 'accepted') continue;
    $reservation['roomPhotos'] = $gallery[$reservation['room']['id']] ?? [];
    $reservation['roommates'] = $roommates[$reservation['id']] ?? [];
  }
  unset($reservation);
  ok(['reservations' => $reservations]);
}

// POST /reservations { roomId, moveIn: "2026-12-01", expectedRent, expectedMoveInCosts, message? }
function route_create_reservation()
{
  $user = require_user('boarder');
  $body = body();
  $roomId = $body['roomId'] ?? null;
  ensure_stays();
  ensure_reservation_terms();
  db()->beginTransaction();
  // Serialize submissions from the same boarder before checking active stays and limits.
  db()->prepare('SELECT user_id FROM users WHERE user_id = ? FOR UPDATE')->execute([$user['user_id']]);
  $stmt = db()->prepare('SELECT r.*, b.name AS listing_name, b.landlord_id, b.boarding_house_id AS listing_id FROM rooms r
    JOIN boarding_houses b ON b.boarding_house_id = r.boarding_house_id WHERE r.room_id = ? AND ' . PUBLIC_LISTING . ' FOR UPDATE');
  $stmt->execute([is_int($roomId) ? $roomId : 0]);
  $room = $stmt->fetch();
  if (!$room) fail(404, 'That room isn’t available any more. Reload the page to see the rooms that are.', ['roomId' => 'Choose a room.']);

  $fields = [];
  $moveIn = is_string($body['moveIn'] ?? null) ? $body['moveIn'] : '';
  $date = DateTime::createFromFormat('!Y-m-d', $moveIn);
  $today = new DateTime('today');
  if (!$date || $date->format('Y-m-d') !== $moveIn) $fields['moveIn'] = 'Choose your preferred move-in date.';
  elseif ($date < $today) $fields['moveIn'] = 'The move-in date can’t be in the past.';
  elseif ($date > (clone $today)->modify('+1 year')) $fields['moveIn'] = 'Choose a date within the next year.';
  $message = is_string($body['message'] ?? null) ? trim($body['message']) : '';
  if (mb_strlen($message) > 500) $fields['message'] = 'Keep your message under 500 characters.';
  if ($fields) fail(422, reset($fields), $fields);

  $stmt = db()->prepare("SELECT 1 FROM reservations v JOIN rooms r ON r.room_id = v.room_id
    LEFT JOIN room_stays s ON s.reservation_id = v.reservation_id
    WHERE v.boarder_id = ? AND r.boarding_house_id = ? AND (
      v.status = 'pending' OR (v.status = 'accepted' AND s.moved_out_at IS NULL AND
        (s.reservation_id IS NOT NULL OR v.move_in_date >= CURDATE() - INTERVAL 30 DAY))) LIMIT 1");
  $stmt->execute([$user['user_id'], $room['listing_id']]);
  if ($stmt->fetchColumn()) fail(409, "You already have an active request or stay at {$room['listing_name']}.");
  $stmt = db()->prepare("SELECT COUNT(*) FROM reservations WHERE boarder_id = ? AND status = 'pending'");
  $stmt->execute([$user['user_id']]);
  if ($stmt->fetchColumn() >= MAX_PENDING_REQUESTS) {
    fail(409, 'You have ' . MAX_PENDING_REQUESTS . ' requests waiting for an answer. Cancel one, or wait for a landlord to reply.');
  }
  if (!$room['is_open'] || $room['slots_taken'] >= $room['capacity']) {
    fail(409, "{$room['name']} has no free bed right now. Choose another room.", ['roomId' => 'This room is full.']);
  }
  if (!matches_room_terms($body, $room)) {
    fail(409, 'Please review the latest rent and move-in charges before sending your request.', null, 'terms_changed');
  }

  db()->prepare('INSERT INTO reservations (room_id, boarder_id, move_in_date, message, created_by) VALUES (?, ?, ?, ?, ?)')
    ->execute([$room['room_id'], $user['user_id'], $moveIn, $message ?: null, $user['user_id']]);
  $id = (int) db()->lastInsertId();
  // Only store values from the locked room, in the same transaction as the request.
  db()->prepare('INSERT INTO reservation_terms (reservation_id, monthly_rent, move_in_advance, move_in_deposit, move_in_fees)
      VALUES (?, ?, ?, ?, ?)')
    ->execute([$id, $room['monthly_rent'], $room['move_in_advance'], $room['move_in_deposit'], $room['move_in_fees']]);
  db()->commit();
  $name = trim($user['first_name'] . ' ' . $user['last_name']);
  notify_about_reservation($room['landlord_id'], 'New reservation request', "$name wants {$room['name']} at {$room['listing_name']}, moving in " . $date->format('M j, Y') . '.', '/landlord/reservations');
  // And by email, if the landlord wants that (the request is saved either way).
  email_new_request(db(), $id);
  ok(['reservation' => load_reservations('v.reservation_id = ?', [$id])[0]], 201);
}

// POST /reservations/{id}/cancel: only while the landlord hasn't answered.
function route_cancel_reservation($params)
{
  $user = require_user('boarder');
  $rows = load_reservations('v.reservation_id = ? AND v.boarder_id = ?', [(int) $params['id'], $user['user_id']]);
  if (!$rows) fail(404, 'That request wasn’t found.');
  $reservation = $rows[0];
  if ($reservation['status'] !== 'pending') fail(409, 'The landlord already answered this request, so it can’t be cancelled here. Message them instead.');

  $update = db()->prepare("UPDATE reservations SET status = 'cancelled', decided_at = NOW(), updated_by = ? WHERE reservation_id = ? AND boarder_id = ? AND status = 'pending'");
  $update->execute([$user['user_id'], $reservation['id'], $user['user_id']]);
  if (!$update->rowCount()) fail(409, 'This request has already been updated. Check My Reservations for its latest status.');
  $listing = $reservation['listing'];
  notify_about_reservation($listing['landlord']['id'], 'Reservation cancelled', "{$reservation['boarder']['name']} cancelled their request for {$reservation['room']['name']} at {$listing['name']}.", '/landlord/reservations');
  audit('reservation.cancelled', 'reservation', $reservation['id'], "{$reservation['boarder']['name']} · {$listing['name']}");
  ok(['reservation' => load_reservations('v.reservation_id = ?', [$reservation['id']])[0]]);
}

// Requests with their room, boarding house, landlord and boarder, newest first.
function load_reservations($where, $args)
{
  ensure_stays();
  ensure_reservation_terms();
  $stmt = db()->prepare("SELECT v.*, s.reservation_id AS held_id, s.moved_in_at, s.moved_out_at, r.name AS room_name, r.monthly_rent, r.capacity, r.description AS room_description, b.address, t.room_type_name, b.boarding_house_id, b.name AS listing_name,
      r.move_in_advance, r.move_in_deposit, r.move_in_fees, q.monthly_rent AS quoted_rent,
      q.move_in_advance AS quoted_advance, q.move_in_deposit AS quoted_deposit, q.move_in_fees AS quoted_fees,
      b.landlord_id, b.contact_number, l.first_name AS l_first, l.last_name AS l_last, l.phone_number AS l_phone,
      u.first_name AS u_first, u.last_name AS u_last, l.is_demo AS demo_owner, u.avatar_path, u.phone_number AS u_phone
    FROM reservations v LEFT JOIN room_stays s ON s.reservation_id = v.reservation_id
    LEFT JOIN reservation_terms q ON q.reservation_id = v.reservation_id
    JOIN rooms r ON r.room_id = v.room_id
    JOIN room_types t ON t.room_type_id = r.room_type_id
    JOIN boarding_houses b ON b.boarding_house_id = r.boarding_house_id
    JOIN users l ON l.user_id = b.landlord_id
    JOIN users u ON u.user_id = v.boarder_id
    WHERE $where
    ORDER BY v.created_at DESC, v.reservation_id DESC");
  $stmt->execute($args);
  return array_map(function ($row) {
    $sharePhone = $row['status'] === 'accepted' && !$row['moved_out_at'];
    $currentCosts = public_room_move_in_costs($row);
    $hasSnapshot = $row['quoted_rent'] !== null;
    return [
      'id' => (int) $row['reservation_id'],
      'status' => $row['status'],
      'stayStatus' => $row['moved_out_at'] ? 'moved_out' : ($row['moved_in_at'] ? 'moved_in' : ($row['held_id'] ? 'reserved' : 'awaiting')),
      'moveIn' => $row['move_in_date'],
      'message' => $row['message'],
      'landlordNote' => $row['landlord_note'],
      'createdAt' => date(DATE_ATOM, strtotime($row['created_at'])),
      'decidedAt' => $row['decided_at'] ? date(DATE_ATOM, strtotime($row['decided_at'])) : null,
      'room' => ['id' => (int) $row['room_id'], 'name' => $row['room_name'], 'type' => $row['room_type_name'],
        'hasSnapshot' => $hasSnapshot,
        'rent' => (int) round($row['quoted_rent'] ?? $row['monthly_rent']),
        'moveInCosts' => $hasSnapshot ? public_room_move_in_costs([
          'move_in_advance' => $row['quoted_advance'], 'move_in_deposit' => $row['quoted_deposit'], 'move_in_fees' => $row['quoted_fees'],
        ]) : $currentCosts,
        'currentRent' => (int) round($row['monthly_rent']), 'currentMoveInCosts' => $currentCosts,
        'capacity' => (int) $row['capacity'], 'description' => $row['room_description']],
      'listing' => [
        'legacySlug' => legacy_listing_slug($row),
        'id' => (int) $row['boarding_house_id'],
        'name' => $row['listing_name'],
        'address' => $row['address'],
        'landlord' => ['id' => (int) $row['landlord_id'], 'name' => trim($row['l_first'] . ' ' . $row['l_last']), 'phone' => $row['contact_number'] ?: ($sharePhone ? ($row['l_phone'] ?: null) : null)],
      ],
      'boarder' => ['id' => (int) $row['boarder_id'], 'avatarPath' => $row['avatar_path'], 'name' => trim($row['u_first'] . ' ' . $row['u_last']), 'phone' => $sharePhone ? ($row['u_phone'] ?: null) : null],
    ];
  }, $stmt->fetchAll());
}

// ---------- Reviews ----------

// POST /listings/{id}/reviews { rating, comment }: only after a recorded move-in. Saving again
// edits the boarder's review (one per boarder per boarding house).
function route_save_review($params)
{
  $user = require_user('boarder');
  $id = public_listing_id_or_404($params['id']);
  if (!has_stayed($user['user_id'], $id)) fail(403, 'You can review this place once the landlord records your move-in.');
  $rating = body()['rating'] ?? null;
  $comment = input('comment');
  $fields = [];
  if (!is_int($rating) || $rating < 1 || $rating > 5) $fields['rating'] = 'Choose a star rating.';
  if (mb_strlen($comment) < REVIEW_MIN) $fields['comment'] = 'Write at least a short sentence (' . REVIEW_MIN . ' characters or more).';
  elseif (mb_strlen($comment) > REVIEW_MAX) $fields['comment'] = 'Keep your review under ' . number_format(REVIEW_MAX) . ' characters.';
  if ($fields) fail(422, reset($fields), $fields);

  $name = trim($user['first_name'] . ' ' . $user['last_name']);
  $stmt = db()->prepare('SELECT review_id FROM reviews WHERE boarding_house_id = ? AND boarder_id = ?');
  $stmt->execute([$id, $user['user_id']]);
  $existing = $stmt->fetchColumn();
  if ($existing) {
    db()->prepare('UPDATE reviews SET rating = ?, comment = ?, reviewer_name = ?, created_at = NOW() WHERE review_id = ?')->execute([$rating, $comment, $name, $existing]);
  } else {
    db()->prepare('INSERT INTO reviews (boarding_house_id, boarder_id, reviewer_name, rating, comment) VALUES (?, ?, ?, ?, ?)')
      ->execute([$id, $user['user_id'], $name, $rating, $comment]);
    $stmt = db()->prepare('SELECT landlord_id, name FROM boarding_houses WHERE boarding_house_id = ?');
    $stmt->execute([$id]);
    $listing = $stmt->fetch();
    notify($listing['landlord_id'], 'New review', "$name rated {$listing['name']} $rating out of 5.", '/landlord/listings/' . $id);
  }
  ok(listing_reviews($id, $user), $existing ? 200 : 201);
}

// DELETE /reviews/{id}: the boarder's own review.
function route_delete_review($params)
{
  $user = require_user('boarder');
  $stmt = db()->prepare('SELECT boarding_house_id FROM reviews WHERE review_id = ? AND boarder_id = ?');
  $stmt->execute([(int) $params['id'], $user['user_id']]);
  $listingId = $stmt->fetchColumn();
  if (!$listingId) fail(404, 'That review wasn’t found.');
  db()->prepare('DELETE FROM reviews WHERE review_id = ?')->execute([(int) $params['id']]);
  ok(listing_reviews((int) $listingId, $user));
}

function has_stayed($userId, $listingId)
{
  ensure_stays();
  $stmt = db()->prepare("SELECT 1 FROM reservations v JOIN rooms r ON r.room_id = v.room_id
    JOIN room_stays s ON s.reservation_id = v.reservation_id
    WHERE v.boarder_id = ? AND r.boarding_house_id = ? AND v.status = 'accepted'
      AND s.moved_in_at IS NOT NULL LIMIT 1");
  $stmt->execute([$userId, $listingId]);
  return (bool) $stmt->fetchColumn();
}
