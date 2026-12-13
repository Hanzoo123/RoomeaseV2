<?php
// Verify alert delivery, retries and notification preferences on a disposable API.
require_once __DIR__ . '/api-fixture.php';
$pdo = new PDO('mysql:host=127.0.0.1;dbname=roomease', 'root', '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$owner = new TestBrowser();
$guest = new TestBrowser();
$person = ['name' => 'No Show Fixture', 'phone' => '09171234567', 'password' => 'Fixture#' . bin2hex(random_bytes(10)) . '2'];
$owner->request('POST', '/auth/register', $person + ['role' => 'landlord', 'email' => 'noshow-landlord@example.test'], 201);
$guest->request('POST', '/auth/register', $person + ['role' => 'boarder', 'email' => 'noshow-boarder@example.test'], 201);
$form = ['name' => 'Baybay Guest Rooms', 'address' => 'Test Street', 'area' => 'Poblacion', 'amenities' => ['Wi-Fi'], 'rooms' => [
  ['name' => 'Room One', 'type' => 'Single Room', 'rent' => 3500, 'capacity' => 1, 'slotsTaken' => 0, 'isOpen' => true]
]];
$listing = $owner->request('POST', '/landlord/listings', $form, 201)['listing'];
$id = $listing['id'];
$pdo->prepare("UPDATE boarding_houses SET moderation_status = 'approved' WHERE boarding_house_id = ?")->execute([$id]);
$request = [
  'roomId' => $listing['rooms'][0]['id'],
  'moveIn' => (new DateTimeImmutable('tomorrow', new DateTimeZone('Asia/Manila')))->format('Y-m-d'),
  'expectedRent' => 3500,
  'expectedMoveInCosts' => ['advance' => null, 'deposit' => null, 'fees' => null],
];
foreach ([true, false] as $alerts) {
  $booking = $guest->request('POST', '/reservations', $request, 201)['reservation']['id'];
  $owner->request('POST', "/landlord/reservations/$booking/decide", ['decision' => 'accept']);
  $guest->request('PATCH', '/me/preferences', ['reservationAlerts' => $alerts]);
  $guest->request('POST', '/notifications/read-all');
  for ($attempt = 0; $attempt < 2; $attempt++) {
    $result = $owner->request('POST', "/landlord/reservations/$booking/stay", ['action' => 'no_show']);
    check($result['reservation']['status'] === 'cancelled', 'Expected cancelled status');
  }
  $messages = $guest->request('GET', '/notifications?unread=1')['notifications'];
  check(count($messages) === (int) $alerts, 'Unexpected number of cancellation alerts');
  if ($alerts) {
    check($messages[0]['title'] === 'Reservation cancelled' && $messages[0]['link'] === "/boarder/reservations#reservation-$booking",
      'Cancellation notification must open the affected reservation');
  }
  check($guest->request('GET', "/listings/$id")['listing']['rooms'][0]['freeSlots'] === 1, 'Expected released bed');
}
echo "PASS cancellation alert links to the reservation, respects preferences and is sent once across retries\n";
