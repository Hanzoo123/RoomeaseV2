<?php
// Disposable API and MariaDB integration tests, run by run-account-security.sh.
require_once __DIR__ . '/api-fixture.php';
$db = new PDO('mysql:host=127.0.0.1;dbname=roomease', 'root', '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$owner = new TestBrowser();
$guest = new TestBrowser();
$person = ['name' => 'Terms Fixture', 'phone' => '09171234567', 'password' => 'Fixture#' . bin2hex(random_bytes(10)) . '2'];
$owner->request('POST', '/auth/register', $person + ['role' => 'landlord', 'email' => 'terms-landlord@example.test'], 201);
$guestId = $guest->request('POST', '/auth/register', $person + ['role' => 'boarder', 'email' => 'terms-boarder@example.test'], 201)['user']['id'];
$costs = ['advance' => 3500, 'deposit' => null, 'fees' => 10.25];
$form = ['name' => 'Terms Test Property', 'address' => 'Test Street', 'area' => 'Poblacion', 'amenities' => ['Wi-Fi'], 'rooms' => [
  ['name' => 'Room One', 'type' => 'Single Room', 'rent' => 3500, 'moveInCosts' => $costs, 'capacity' => 1, 'slotsTaken' => 0, 'isOpen' => true]
]];
$listing = $owner->request('POST', '/landlord/listings', $form, 201)['listing'];
$id = $listing['id'];
$room = $listing['rooms'][0]['id'];
$db->prepare("UPDATE boarding_houses SET moderation_status = 'approved' WHERE boarding_house_id = ?")->execute([$id]);
$tomorrow = (new DateTimeImmutable('tomorrow', new DateTimeZone('Asia/Manila')))->format('Y-m-d');
$request = ['roomId' => $room, 'moveIn' => $tomorrow];
$quote = ['expectedRent' => 3500, 'expectedMoveInCosts' => $costs];
$changed = function ($body) use ($guest) {
  $handle = $guest->prepare('POST', '/reservations', $body);
  $payload = json_decode(curl_exec($handle), true, 512, JSON_THROW_ON_ERROR);
  check(curl_getinfo($handle, CURLINFO_RESPONSE_CODE) === 409 && ($payload['code'] ?? '') === 'terms_changed', 'Expected terms_changed');
};
$changed($request); // An older bundle must not silently accept current prices.
$changed($request + ['expectedRent' => 3500, 'expectedMoveInCosts' => ['advance' => 3500, 'fees' => 10.25]]);
$edit = $db->prepare('UPDATE rooms SET monthly_rent = ?, move_in_deposit = ?, move_in_fees = ? WHERE room_id = ?');
$edit->execute([5500, null, 10.25, $room]);
$changed($request + $quote);
$quote['expectedRent'] = 5500;
$edit->execute([5500, 0, 10.25, $room]);
$changed($request + $quote); // Unknown and zero are different.
$quote['expectedMoveInCosts']['deposit'] = 0;
$edit->execute([5500, 0, 10.26, $room]);
$changed($request + $quote);
check(!$guest->request('GET', '/reservations')['reservations'], 'A stale quote created a reservation');
echo "PASS missing, stale and incomplete terms rejected, including null to zero and one-cent changes\n";

$quote['expectedMoveInCosts']['fees'] = 10.26;
$booking = $guest->request('POST', '/reservations', $request + $quote, 201)['reservation'];
$bookingId = $booking['id'];
check($booking['room']['hasSnapshot'] && $booking['room']['moveInCosts'] === $quote['expectedMoveInCosts'], 'Reloaded quote not recorded');
$edit->execute([6500, 2000, null, $room]);
$approval = $owner->request('POST', "/landlord/reservations/$bookingId/decide", ['decision' => 'accept'])['reservation'];
check($approval['room']['rent'] === 5500 && $approval['room']['currentRent'] === 6500, 'Approval replaced the original quote');
$stay = "/landlord/reservations/$bookingId/stay";
$owner->request('POST', $stay, ['action' => 'move_in']);
$owner->request('POST', $stay, ['action' => 'move_out']);
$edit->execute([7000, 3500, null, $room]);
foreach ([[$guest, '/reservations'], [$owner, '/landlord/reservations']] as [$browser, $path]) {
  $receipt = $browser->request('GET', $path)['reservations'][0]['room'];
  check($receipt['hasSnapshot'] && $receipt['rent'] === 5500 && $receipt['moveInCosts'] === $quote['expectedMoveInCosts'], 'Checkout history changed');
  check($receipt['currentRent'] === 7000 && $receipt['currentMoveInCosts'] === ['advance' => 3500, 'deposit' => 3500, 'fees' => null], 'Missing current terms');
}
echo "PASS refreshed request, approval and both checkout histories retain original terms after repricing\n";

// A reservation from before rollout has no reliable quote. Never present live data as a snapshot.
$db->prepare("INSERT INTO reservations (room_id, boarder_id, move_in_date, status) VALUES (?, ?, ?, 'cancelled')")
  ->execute([$room, $guestId, $tomorrow]);
$legacy = $guest->request('GET', '/reservations')['reservations'][0]['room'];
check(!$legacy['hasSnapshot'] && $legacy['rent'] === 7000 && $legacy['moveInCosts'] === $legacy['currentMoveInCosts'], 'Legacy fallback incorrect');
echo "PASS legacy reservations have current listed prices without an invented quote\n";
