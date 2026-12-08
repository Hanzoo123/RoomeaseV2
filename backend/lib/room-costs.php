<?php
// A blank charge means unknown. An explicit zero means the landlord does not charge it.
const MOVE_IN_COST_COLUMNS = [
  'advance' => 'move_in_advance',
  'deposit' => 'move_in_deposit',
  'fees' => 'move_in_fees',
];

function public_room_move_in_costs($room)
{
  $costs = [];
  foreach (MOVE_IN_COST_COLUMNS as $key => $column) {
    $amount = $room[$column] ?? null;
    $costs[$key] = $amount === null ? null : (float) $amount;
  }
  return $costs;
}
