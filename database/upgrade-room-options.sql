-- Select the existing RoomEase database in phpMyAdmin before importing.
-- Add only missing room fields. Existing rooms and values are preserved.
SELECT CONCAT_WS(', ',
  IF(COUNT(CASE WHEN COLUMN_NAME = 'availability_confirmed_at' THEN 1 END), NULL,
    'ADD COLUMN availability_confirmed_at TIMESTAMP NULL DEFAULT NULL'),
  IF(COUNT(CASE WHEN COLUMN_NAME = 'move_in_advance' THEN 1 END), NULL,
    'ADD COLUMN move_in_advance DECIMAL(8,2) NULL DEFAULT NULL'),
  IF(COUNT(CASE WHEN COLUMN_NAME = 'move_in_deposit' THEN 1 END), NULL,
    'ADD COLUMN move_in_deposit DECIMAL(8,2) NULL DEFAULT NULL'),
  IF(COUNT(CASE WHEN COLUMN_NAME = 'move_in_fees' THEN 1 END), NULL,
    'ADD COLUMN move_in_fees DECIMAL(8,2) NULL DEFAULT NULL')
) INTO @room_changes
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'rooms';

SET @room_sql = IF(@room_changes = '', 'SELECT 1', CONCAT('ALTER TABLE rooms ', @room_changes));
PREPARE upgrade_rooms FROM @room_sql;
EXECUTE upgrade_rooms;
DEALLOCATE PREPARE upgrade_rooms;
