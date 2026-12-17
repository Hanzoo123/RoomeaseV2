-- RoomEase upgrade from main to the pre-Phase-1 Tailwind release.
-- First export the existing database in phpMyAdmin and verify the backup.
-- Use the selected RoomEase database. Never run the full installation SQL on live data.
-- Requires CREATE and, for older installations only, ALTER on rooms.
-- Existing bookings have no historical quote until a real quote is recorded.
-- Safe to repeat. The last queries should return four room fields and two tables.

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

CREATE TABLE IF NOT EXISTS reservation_terms (
    reservation_id INT PRIMARY KEY,
    monthly_rent DECIMAL(10,2) NOT NULL,
    move_in_advance DECIMAL(8,2) DEFAULT NULL,
    move_in_deposit DECIMAL(8,2) DEFAULT NULL,
    move_in_fees DECIMAL(8,2) DEFAULT NULL,
    FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_appearance (
    user_id INT NOT NULL PRIMARY KEY,
    themeMode VARCHAR(16) NOT NULL DEFAULT 'system',
    colorTheme VARCHAR(16) NOT NULL DEFAULT 'blue',
    fontSize VARCHAR(16) NOT NULL DEFAULT 'default',
    density VARCHAR(16) NOT NULL DEFAULT 'comfortable',
    sidebar VARCHAR(16) NOT NULL DEFAULT 'expanded',
    motion VARCHAR(16) NOT NULL DEFAULT 'on',
    CONSTRAINT fk_appearance_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SELECT COLUMN_NAME, COLUMN_TYPE FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'rooms'
  AND COLUMN_NAME IN ('availability_confirmed_at', 'move_in_advance', 'move_in_deposit', 'move_in_fees')
ORDER BY COLUMN_NAME;
SELECT TABLE_NAME FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('reservation_terms', 'user_appearance')
ORDER BY TABLE_NAME;
