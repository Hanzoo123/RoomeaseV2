<?php
// Shared by the dashboard and listing details. A warning never makes a decision for the reviewer.
function review_checks($listing, $minRent, $maxRent, $hasPhotos, $hasUtilities)
{
  $address = trim((string) $listing['address']);
  $rules = array_filter(array_map('trim', explode("\n", (string) $listing['house_rules'])));
  return [
    ['Full street address', mb_strlen($address) >= 8 && mb_strtolower($address) !== mb_strtolower($listing['area']), 'Add the full street address.'],
    ['At least one photo', (bool) $hasPhotos, 'Upload at least one photo.'],
    ['Description of 40+ characters', mb_strlen(trim((string) $listing['description'])) >= 40, 'Describe the property in at least 40 characters.'],
    ['Rent between ₱500 and ₱15,000', $minRent !== null && $minRent >= 500 && $maxRent <= 15000, 'Confirm the monthly rent for each room.'],
    ['At least one room', $minRent !== null, 'Add at least one room.'],
    ['Bills included are listed', (bool) $hasUtilities, 'Specify how utilities are billed.'],
    ['House rules are listed', count($rules) > 0, 'List the house rules.'],
    ['Map pin set', $listing['latitude'] !== null && $listing['longitude'] !== null, 'Set the map pin for the property.'],
  ];
}

function review_feedback($checks)
{
  $suggestions = [];
  foreach ($checks as [, $ok, $suggestion]) {
    if (!$ok) $suggestions[] = $suggestion;
  }
  return $suggestions ? "Please review these items before resubmitting:\n• " . implode("\n• ", $suggestions) : '';
}
