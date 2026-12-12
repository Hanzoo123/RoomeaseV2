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
  'rooms' => [['name' => 'Room A'] + $room, ['name' => 'Room B'] + $room]];
$listing = $owner->request('POST', '/landlord/listings', $form, 201)['listing'];
$id = $listing['id'];
$path = "/landlord/listings/$id";
foreach ($listing['rooms'] as $index => $stored) {
  $form['rooms'][$index]['id'] = $stored['id'];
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
array_pop($form['rooms']);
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
$owner->request('PUT', $path, $form);
$boarder->request('POST', '/reservations', ['roomId' => $removeId, 'moveIn' => $tomorrow], 404);
echo "PASS incoming reservation blocks deletion, and a deleted room cannot be booked\n";
