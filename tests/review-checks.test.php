<?php
if (PHP_SAPI !== 'cli') exit;
require_once __DIR__ . '/../backend/admin/includes/review_checks.php';

$listing = [
  'address' => '12 Sample Street',
  'area' => 'Poblacion',
  'description' => str_repeat('a', 40),
  'house_rules' => 'Quiet after 10pm',
  'latitude' => 10.7,
  'longitude' => 124.8,
];

if (review_feedback(review_checks($listing, 500, 15000, true, true)) !== '') {
  throw new RuntimeException('Complete listings at the rent boundaries should pass.');
}
$photo = review_feedback(review_checks($listing, 500, 15000, false, true));
if (substr_count($photo, '•') !== 1 || !str_contains($photo, 'Upload at least one photo.')) {
  throw new RuntimeException('Only the missing photo should be mentioned.');
}
foreach ([[499, 500], [500, 15001]] as [$low, $high]) {
  if (!str_contains(review_feedback(review_checks($listing, $low, $high, true, true)), 'rent')) {
    throw new RuntimeException('Check both ends of the rent range.');
  }
}
$listing['address'] = ' POBLACION ';
$listing['description'] = 'Private text';
$listing['house_rules'] = "  \n ";
$listing['latitude'] = null;
$draft = review_feedback(review_checks($listing, null, null, false, false));
if (substr_count($draft, '•') !== 8 || mb_strlen($draft) > 500 || str_contains($draft, 'Private text')) {
  throw new RuntimeException('Full feedback must fit the modal and use only checklist suggestions.');
}
echo "Review checks passed.\n";
