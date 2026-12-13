<?php
// Run against the isolated MariaDB and multi-worker API in run-account-security.sh.
require_once __DIR__ . '/api-fixture.php';
$db = new PDO('mysql:host=127.0.0.1;dbname=roomease', 'root', '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$owner = new TestBrowser();
$boarder = new TestBrowser();
$person = ['name' => 'Listing Fixture', 'phone' => '09171234567', 'password' => 'Qa!' . bin2hex(random_bytes(12)) . '8'];
$owner->request('POST', '/auth/register', $person + ['email' => 'owner-fixture@example.test', 'role' => 'landlord'], 201);
$guest = $boarder->request('POST', '/auth/register', $person + ['email' => 'guest-fixture@example.test', 'role' => 'boarder'], 201)['user'];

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
$other->request('POST', '/auth/register', $person + ['email' => 'second-guest@example.test', 'role' => 'boarder'], 201);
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
