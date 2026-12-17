<?php
// Disposable API and MariaDB integration tests, run by run-account-security.sh.
require_once __DIR__ . '/api-fixture.php';
$pdo = new PDO('mysql:host=127.0.0.1;dbname=roomease', 'root', '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$owner = new TestBrowser();
$guest = new TestBrowser();
$person = ['name' => 'Review Fixture', 'phone' => '09171234567', 'password' => 'Fixture#' . bin2hex(random_bytes(10)) . '2'];
$owner->request('POST', '/auth/register', $person + ['role' => 'landlord', 'email' => 'review-landlord@example.test'], 201);
$guestId = $guest->request('POST', '/auth/register', $person + ['role' => 'boarder', 'email' => 'review-boarder@example.test'], 201)['user']['id'];
$form = ['name' => 'Review Test Property', 'address' => 'Test Street', 'area' => 'Poblacion', 'amenities' => ['Wi-Fi'], 'rooms' => [
  ['name' => 'Room One', 'type' => 'Single Room', 'rent' => 3500, 'capacity' => 2, 'slotsTaken' => 0, 'isOpen' => true]
]];
$listing = $owner->request('POST', '/landlord/listings', $form, 201)['listing'];
$id = $listing['id'];
$room = $listing['rooms'][0]['id'];
$pdo->prepare("UPDATE boarding_houses SET moderation_status = 'approved' WHERE boarding_house_id = ?")->execute([$id]);

$request = ['roomId' => $room, 'moveIn' => (new DateTimeImmutable('tomorrow', new DateTimeZone('Asia/Manila')))->format('Y-m-d'),
  'expectedRent' => 3500, 'expectedMoveInCosts' => $listing['rooms'][0]['moveInCosts']];
$approve = function () use ($guest, $owner, $request) {
  $bookingId = $guest->request('POST', '/reservations', $request, 201)['reservation']['id'];
  $owner->request('POST', "/landlord/reservations/$bookingId/decide", ['decision' => 'accept']);
  return "/landlord/reservations/$bookingId/stay";
};
$reviews = "/listings/$id/reviews";
$review = ['rating' => 5, 'comment' => 'The room was clean and quiet.'];
$count = $guest->request('GET', '/reviews/highlights')['count'];
$stay = $approve();
check(!$guest->request('GET', $reviews)['canReview'], 'Approval allowed a review before arrival');
$guest->request('POST', $reviews, $review, 403);

// Simulate a review written on the old release before a no-show.
$pdo->prepare("INSERT INTO reviews (boarding_house_id, boarder_id, reviewer_name, rating, comment, created_at)
  VALUES (?, ?, 'Review Fixture', 5, 'Looking forward to arriving tomorrow', NOW() - INTERVAL 1 HOUR)")->execute([$id, $guestId]);
$owner->request('POST', $stay, ['action' => 'no_show']);
$guest->request('POST', $reviews, $review, 403);
check(!$guest->request('GET', $reviews)['reviews'], 'No-show still appears in reviews');
check($guest->request('GET', "/listings/$id")['listing']['rating']['count'] === 0, 'No-show still counts on listing');
check($guest->request('GET', '/reviews/highlights')['count'] === $count, 'No-show still counts on homepage');

$stay = $approve();
$owner->request('POST', $stay, ['action' => 'move_in']);
$after = $guest->request('GET', $reviews);
check($after['canReview'] && !$after['reviews'], 'Rebooking revived a pre-arrival review or blocked an eligible guest');
check($guest->request('POST', $reviews, $review)['rating']['count'] === 1, 'Checked-in review missing');
$owner->request('POST', $stay, ['action' => 'move_out']);
check($guest->request('GET', $reviews)['canReview'], 'Checkout blocked review');
check($guest->request('GET', '/reviews/highlights')['count'] === $count + 1, 'Completed stay missing from highlights');
echo "PASS reviews require actual move-in and remain eligible after checkout\n";
