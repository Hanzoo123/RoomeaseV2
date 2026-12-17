-- Select the existing RoomEase database in phpMyAdmin. Verify your backup first.
-- Safe to repeat after a partial import. No existing values or bookings are replaced.
-- The previous main schema already has all four room fields.
-- For older MariaDB installations, add only fields that are still missing.
-- MySQL skips this MariaDB-only statement. See README for older MySQL installations.
/*M!100002
ALTER TABLE rooms
    ADD COLUMN IF NOT EXISTS availability_confirmed_at TIMESTAMP NULL DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS move_in_advance DECIMAL(8,2) NULL DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS move_in_deposit DECIMAL(8,2) NULL DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS move_in_fees DECIMAL(8,2) NULL DEFAULT NULL
*/;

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

-- Expect 4 room fields, 5 reservation fields and 7 appearance fields.
-- These checks show column definitions only, never user data.
SHOW COLUMNS FROM rooms WHERE Field IN
    ('availability_confirmed_at', 'move_in_advance', 'move_in_deposit', 'move_in_fees');
SHOW COLUMNS FROM reservation_terms;
SHOW COLUMNS FROM user_appearance;
