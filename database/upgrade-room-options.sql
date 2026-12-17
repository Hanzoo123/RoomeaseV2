-- Room-only repair for MariaDB 10.0.2 or later. Select the RoomEase database first.
-- For MySQL use backend/tools/upgrade-room-options.php instead.
ALTER TABLE rooms
    ADD COLUMN IF NOT EXISTS availability_confirmed_at TIMESTAMP NULL DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS move_in_advance DECIMAL(8,2) NULL DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS move_in_deposit DECIMAL(8,2) NULL DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS move_in_fees DECIMAL(8,2) NULL DEFAULT NULL;

SHOW COLUMNS FROM rooms WHERE Field IN
    ('availability_confirmed_at', 'move_in_advance', 'move_in_deposit', 'move_in_fees');
