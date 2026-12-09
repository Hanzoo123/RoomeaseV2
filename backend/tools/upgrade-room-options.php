<?php
// Adds the room fields used by availability confirmation and move-in costs.
require __DIR__ . '/lib.php';

$pdo = tool_db();
$lock = hash('sha256', database_name() . ':room-options-upgrade');
$acquire = $pdo->prepare('SELECT GET_LOCK(?, 15)');
$acquire->execute([$lock]);
if ((int) $acquire->fetchColumn() !== 1) stop('Could not lock the database upgrade. Try again after the other upgrade finishes.');

$columns = [
  'availability_confirmed_at' => 'TIMESTAMP NULL DEFAULT NULL',
  'move_in_advance' => 'DECIMAL(8,2) NULL DEFAULT NULL',
  'move_in_deposit' => 'DECIMAL(8,2) NULL DEFAULT NULL',
  'move_in_fees' => 'DECIMAL(8,2) NULL DEFAULT NULL',
];

try {
  $existing = $pdo->query("SELECT COLUMN_NAME FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'rooms'")->fetchAll(PDO::FETCH_COLUMN);
  if (!$existing) stop('The rooms table was not found in the configured database.');
  $missing = array_diff_key($columns, array_fill_keys($existing, true));
  if ($missing) {
    $add = [];
    foreach ($missing as $name => $definition) $add[] = "ADD COLUMN `$name` $definition";
    $pdo->exec('ALTER TABLE rooms ' . implode(', ', $add));
  }
  say($missing ? 'Room options upgraded. Existing costs and availability confirmations are preserved.' : 'Room options are already up to date.');
} finally {
  $pdo->prepare('SELECT RELEASE_LOCK(?)')->execute([$lock]);
}
