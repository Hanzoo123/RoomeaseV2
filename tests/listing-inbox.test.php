<?php
// Disposable API and MariaDB integration tests, run by run-account-security.sh.
require_once __DIR__ . '/api-fixture.php';
$pdo = new PDO('mysql:host=127.0.0.1;dbname=roomease', 'root', '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$owner = new TestBrowser();
$guest = new TestBrowser();
$person = ['name' => 'Inbox Fixture', 'phone' => '09171234567', 'password' => 'Fixture#' . bin2hex(random_bytes(10)) . '2'];
$owner->request('POST', '/auth/register', $person + ['role' => 'landlord', 'email' => 'inbox-landlord@example.test'], 201);
$guestId = $guest->request('POST', '/auth/register', $person + ['role' => 'boarder', 'email' => 'inbox-boarder@example.test'], 201)['user']['id'];
$form = ['name' => 'Inbox Test Property', 'address' => 'Test Street', 'area' => 'Poblacion', 'amenities' => ['Wi-Fi'], 'rooms' => [
  ['name' => 'Room One', 'type' => 'Single Room', 'rent' => 3500, 'capacity' => 2, 'slotsTaken' => 0, 'isOpen' => true]
]];
$listing = $owner->request('POST', '/landlord/listings', $form, 201)['listing'];
$id = $listing['id'];
$room = $listing['rooms'][0]['id'];
$pdo->prepare("UPDATE boarding_houses SET moderation_status = 'approved' WHERE boarding_house_id = ?")->execute([$id]);
$form['originalRents'] = [$room => 3500];
$form['originalOccupancy'] = [$room => 0];
$form['originalRoomDetails'] = [$room => $listing['rooms'][0]['detailsRevision']];
$form['rooms'][0]['id'] = $room;
$owner->request('PATCH', "/landlord/rooms/$room", ['isOpen' => false]);
$form['description'] = 'Updated description';
$owner->request('PUT', "/landlord/listings/$id", $form, 409); // Older bundle without an availability baseline.
$form['originalOpen'] = [$room => true];
$saved = $owner->request('PUT', "/landlord/listings/$id", $form)['listing'];
check(!$saved['rooms'][0]['isOpen'] && $saved['description'] === $form['description'], 'Unrelated edit reopened a closed room');
$request = ['roomId' => $room, 'moveIn' => (new DateTimeImmutable('tomorrow', new DateTimeZone('Asia/Manila')))->format('Y-m-d'),
  'expectedRent' => 3500, 'expectedMoveInCosts' => $listing['rooms'][0]['moveInCosts']];
$guest->request('POST', '/reservations', $request, 409);
$form['originalOpen'][$room] = false;
$owner->request('PUT', "/landlord/listings/$id", $form);
$bookingId = $guest->request('POST', '/reservations', $request, 201)['reservation']['id'];
echo "PASS closed room survives unrelated edits and can be explicitly reopened\n";

$chat = $guest->request('POST', '/conversations', ['listingId' => $id], 201)['conversation']['id'];
$messages = "/conversations/$chat/messages";
$owner->request('POST', "/conversations/$chat/read");
$first = $guest->request('POST', $messages, ['body' => 'Arrival time?'], 201)['message']['id'];
$second = $guest->request('POST', $messages, ['body' => 'Following up'], 201)['message']['id'];
// Set equal timestamps deterministically, independent of test-machine speed.
$pdo->prepare('UPDATE messages m JOIN conversations c USING (conversation_id)
  SET m.created_at = c.landlord_last_read WHERE c.conversation_id = ?')->execute([$chat]);
$unread = fn() => $owner->request('GET', '/conversations')['conversations'][0]['unread'];
check($unread() === 2, 'Same-second messages missing from unread count');
$owner->request('GET', "$messages?after=$first");
check($unread() === 2, 'A background fetch marked messages read');
$owner->request('GET', "$messages?seen=1");
check($unread() === 0, 'Opening the conversation did not clear the unread badge');
echo "PASS same-second replies count until read\n";

$owner->request('POST', "/landlord/reservations/$bookingId/decide", ['decision' => 'accept']);
$owner->request('DELETE', "/landlord/listings/$id", null, 409);
$stay = "/landlord/reservations/$bookingId/stay";
check($guest->request('GET', '/reservations')['reservations'][0]['stayStatus'] === 'reserved', 'Deletion lost the approved arrival');
check($owner->request('POST', $stay, ['action' => 'move_in'])['reservation']['stayStatus'] === 'moved_in', 'Approved arrival could not move in');
$owner->request('DELETE', "/landlord/listings/$id", null, 409);
$owner->request('POST', $stay, ['action' => 'move_out']);
$owner->request('DELETE', "/landlord/listings/$id");
echo "PASS deletion preserves approved arrivals and succeeds after checkout\n";

$guest->request('POST', '/notifications/read-all');
$ins = $pdo->prepare('INSERT INTO notifications(user_id, title, body, is_read) VALUES (?, ?, ?, ?)');
$ins->execute([$guestId, 'Reminder', 'Older unread reminder', 0]);
$reminder = (int) $pdo->lastInsertId();
for ($i = 0; $i < 100; $i++) $ins->execute([$guestId, 'Seen notice', 'Fixture', 1]);
$recent = $guest->request('GET', '/notifications');
check($recent['unread'] === 1 && !array_filter($recent['notifications'], fn($row) => !$row['read']), 'Expected older unread fixture');
$filtered = $guest->request('GET', '/notifications?unread=1');
check(array_column($filtered['notifications'], 'id') === [$reminder], 'Older reminder missing from unread list');
for ($i = 0; $i < 100; $i++) $ins->execute([$guestId, 'Another unread notice', 'Fixture', 0]);
$page = $guest->request('GET', '/notifications?unread=1');
check($page['unread'] === 101 && count($page['notifications']) === 100 && $page['nextBefore'], 'Invalid first unread page');
$last = $guest->request('GET', '/notifications?unread=1&before=' . $page['nextBefore']);
check(array_column($last['notifications'], 'id') === [$reminder] && $last['nextBefore'] === null, 'Missing reminder on final page');
$read = $guest->request('POST', "/notifications/$reminder/read");
check($read['unread'] === 100, 'Opening an older reminder did not update total');
check($guest->request('POST', '/notifications/read-all')['unread'] === 0, 'Mark all read did not clear total');
echo "PASS unread notification paging, item read and mark all read\n";
