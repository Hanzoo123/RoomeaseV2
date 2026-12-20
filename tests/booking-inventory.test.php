<?php
// Run against the isolated MariaDB and multi-worker API in run-account-security.sh.
require_once __DIR__ . '/api-fixture.php';
$db = new PDO('mysql:host=127.0.0.1;dbname=roomease', 'root', '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$owner = new TestBrowser();
$boarder = new TestBrowser();
$person = ['name' => 'Listing Fixture', 'phone' => '09171234567', 'password' => 'Qa!' . bin2hex(random_bytes(12)) . '8'];
$owner->register($person + ['email' => 'owner-fixture@example.test', 'role' => 'landlord']);
$guest = $boarder->register($person + ['email' => 'guest-fixture@example.test', 'role' => 'boarder'])['user'];

$room = ['type' => 'Single Room', 'rent' => 3500, 'capacity' => 2, 'slotsTaken' => 0, 'isOpen' => true];
$form = ['name' => 'Sample Property', 'address' => 'Test Street', 'area' => 'Poblacion', 'amenities' => ['Wi-Fi'],
  'rooms' => [['name' => 'Room A'] + $room, ['name' => 'Room B'] + $room, ['name' => 'Unused'] + $room]];
$listing = $owner->request('POST', '/landlord/listings', $form, 201)['listing'];
$id = $listing['id'];
$path = "/landlord/listings/$id";
foreach ($listing['rooms'] as $index => $stored) {
  $form['rooms'][$index]['id'] = $stored['id'];
  $form['originalRoomDetails'][$stored['id']] = $stored['detailsRevision'];
  $form['originalRents'][$stored['id']] = $stored['rent'];
  $form['originalOccupancy'][$stored['id']] = $stored['slotsTaken'];
}
$edit = $form;
$edit['rooms'][0]['rent'] = 4100;
$result = $owner->request('PUT', $path, $edit)['listing'];
check($result['rooms'][0]['rent'] === 4100, 'Fresh price change failed');
$form['description'] = 'Description from the older form';
$result = $owner->request('PUT', $path, $form)['listing'];
check($result['rooms'][0]['rent'] === 4100 && $result['description'] === $form['description'], 'Unrelated edit lost the newer rent');
$edit['rooms'][0]['rent'] = 3900;
$owner->request('PUT', $path, $edit, 409);
unset($edit['originalRents']);
$owner->request('PUT', $path, $edit, 409);
echo "PASS fresh, stale, conflicting and legacy rent edits\n";

$removeId = $form['rooms'][1]['id'];
$unusedId = array_pop($form['rooms'])['id'];
$historyRoom = array_pop($form['rooms']);
$db->prepare("UPDATE boarding_houses SET moderation_status = 'approved' WHERE boarding_house_id = ?")->execute([$id]);
$tomorrow = (new DateTimeImmutable('tomorrow', new DateTimeZone('Asia/Manila')))->format('Y-m-d');

// Hold a pending booking uncommitted until the HTTP edit finishes validation and waits
// for our transaction. Then commit it, just as the booking endpoint would.
$db->beginTransaction();
$db->prepare('SELECT room_id FROM rooms WHERE room_id = ? FOR UPDATE')->execute([$removeId]);
$db->prepare('INSERT INTO reservations (room_id, boarder_id, move_in_date) VALUES (?, ?, ?)')->execute([$removeId, $guest['id'], $tomorrow]);
$reservationId = $db->lastInsertId();
$editRequest = $owner->prepare('PUT', $path, $form);
$multi = curl_multi_init();
curl_multi_add_handle($multi, $editRequest);
$waiting = $db->prepare('SELECT COUNT(*) FROM information_schema.INNODB_LOCK_WAITS w
  JOIN information_schema.INNODB_TRX t ON t.trx_id = w.blocking_trx_id WHERE t.trx_mysql_thread_id = CONNECTION_ID()');
$deadline = microtime(true) + 6;
do {
  curl_multi_exec($multi, $running);
  $waiting->execute();
  if ($waiting->fetchColumn() > 0) break;
  check($running && microtime(true) < $deadline, 'Deletion never waited for the booking lock');
  usleep(100000);
} while (true);
$db->commit();
do {
  curl_multi_exec($multi, $running);
  if ($running) curl_multi_select($multi);
} while ($running);
check(curl_getinfo($editRequest, CURLINFO_RESPONSE_CODE) === 409, 'Overlapping deletion succeeded');
curl_multi_remove_handle($multi, $editRequest);
$requests = $boarder->request('GET', '/reservations')['reservations'];
check(count($requests) === 1 && $requests[0]['room']['id'] === $removeId, 'Pending reservation disappeared');
$boarder->request('POST', "/reservations/$reservationId/cancel");
$owner->request('PUT', $path, $form, 422);
$request = ['moveIn' => $tomorrow, 'expectedRent' => 3500, 'expectedMoveInCosts' => ['advance' => null, 'deposit' => null, 'fees' => null]];
$declined = $boarder->request('POST', '/reservations', ['roomId' => $removeId] + $request, 201)['reservation']['id'];
$owner->request('POST', "/landlord/reservations/$declined/decide", ['decision' => 'decline']);
$owner->request('PUT', $path, $form, 422);

// Closing a room instead keeps both records. An unused room can still be deleted.
$form['originalOpen'][$removeId] = true;
$historyRoom['isOpen'] = false;
$form['rooms'][] = $historyRoom;
$saved = $owner->request('PUT', $path, $form)['listing'];
check($saved['rooms'][1]['hasReservationHistory'] && !$saved['rooms'][1]['isOpen'], 'History room was not closed and protected');
$records = array_column($boarder->request('GET', '/reservations')['reservations'], 'status', 'id');
check($records[$reservationId] === 'cancelled' && $records[$declined] === 'declined', 'Booking history was lost');
$boarder->request('POST', '/reservations', ['roomId' => $unusedId] + $request, 404);
echo "PASS pending, cancelled and declined history survives room removal attempts and closure\n";

// Reducing capacity and approving the first guest must keep the last bed unavailable.
$other = new TestBrowser();
$other->register($person + ['email' => 'second-guest@example.test', 'role' => 'boarder']);
$firstId = $form['rooms'][0]['id'];
$request['roomId'] = $firstId;
$request['expectedRent'] = 4100;
$one = $boarder->request('POST', '/reservations', $request, 201)['reservation']['id'];
$two = $other->request('POST', '/reservations', $request, 201)['reservation']['id'];
foreach (['originalOccupancy', 'originalRents', 'originalRoomDetails'] as $key) unset($form[$key][$unusedId]);
$form['originalOpen'][$removeId] = false;
$smaller = $form;
$smaller['rooms'][0]['capacity'] = 1;
$smaller['rooms'][0]['moveInCosts'] = ['deposit' => 3500];
$owner->request('PUT', $path, $smaller);
$owner->request('POST', "/landlord/reservations/$one/decide", ['decision' => 'accept']);
$form['description'] = 'Stale description edit';
$owner->request('PUT', $path, $form, 409);
unset($form['originalRoomDetails']);
$owner->request('PUT', $path, $form, 409);
$owner->request('POST', "/landlord/reservations/$two/decide", ['decision' => 'accept'], 409);
$live = $owner->request('GET', '/landlord/listings')['listings'][0]['rooms'][0];
check($live['capacity'] === 1 && $live['slotsTaken'] === 1 && $live['moveInCosts']['deposit'] == 3500, 'Stale form overwrote capacity or deposit');
echo "PASS stale edits preserve move-in charges and cannot reopen a held bed\n";

// Two browsers for one boarder submit the last allowed request at once.
$guestWindow = new TestBrowser();
$guestWindow->request('POST', '/auth/login', ['role' => 'boarder', 'email' => 'guest-fixture@example.test', 'password' => $person['password']]);
$ownerWindow = new TestBrowser();
$ownerWindow->request('POST', '/auth/login', ['role' => 'landlord', 'email' => 'owner-fixture@example.test', 'password' => $person['password']]);
$requests = [];
$pending = [];
for ($index = 0; $index < 6; $index++) {
  $property = $owner->request('POST', '/landlord/listings', [
    'name' => "Limit Fixture $index", 'address' => 'Test Street', 'area' => 'Poblacion', 'amenities' => ['Wi-Fi'],
    'rooms' => [['name' => 'Only Room', 'capacity' => 1] + $room],
  ], 201)['listing'];
  $db->prepare("UPDATE boarding_houses SET moderation_status = 'approved' WHERE boarding_house_id = ?")->execute([$property['id']]);
  $requests[] = ['roomId' => $property['rooms'][0]['id'], 'expectedRent' => 3500] + $request;
  if ($index < 4) $pending[] = $boarder->request('POST', '/reservations', $requests[$index], 201)['reservation']['id'];
}
$results = parallelResponses([
  $boarder->prepare('POST', '/reservations', $requests[4]),
  $guestWindow->prepare('POST', '/reservations', $requests[5]),
]);
$statuses = array_column($results, 0);
sort($statuses);
check($statuses === [201, 409], 'Concurrent requests did not respect the pending limit');
$count = $db->prepare("SELECT COUNT(*) FROM reservations WHERE boarder_id = ? AND status = 'pending'");
$count->execute([$guest['id']]);
check((int) $count->fetchColumn() === 5, 'Expected exactly five pending requests');
echo "PASS simultaneous requests for different properties respect the five-request limit\n";

// The order may vary. Only an approval that wins before closure may hold a bed.
foreach ($pending as $index => $booking) {
  $roomId = $requests[$index]['roomId'];
  [$approval, $closed] = parallelResponses([
    $owner->prepare('POST', "/landlord/reservations/$booking/decide", ['decision' => 'accept']),
    $ownerWindow->prepare('PATCH', "/landlord/rooms/$roomId", ['isOpen' => false]),
  ]);
  check($closed[0] === 200 && in_array($approval[0], [200, 409], true), 'Unexpected response during concurrent room closure');
  $state = $db->query("SELECT r.is_open, r.slots_taken, v.status, s.reservation_id AS held
    FROM rooms r JOIN reservations v ON r.room_id = v.room_id LEFT JOIN room_stays s ON v.reservation_id = s.reservation_id
    WHERE v.reservation_id = $booking")->fetch(PDO::FETCH_ASSOC);
  $accepted = $approval[0] === 200;
  check(!$state['is_open'] && (int) $state['slots_taken'] === (int) $accepted &&
    (bool) $state['held'] === $accepted && $state['status'] === ($accepted ? 'accepted' : 'pending'), 'Inconsistent bed or status after closure');
}
echo "PASS concurrent approval and closing preserve occupancy and the final room state\n";
