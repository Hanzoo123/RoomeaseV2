-- =========================================================
-- RoomEase demo data for local development
-- =========================================================
-- Import only into a fresh local database after database/roomease.sql.
-- The demo accounts use the public passwords documented in the README.
-- Never import these fixtures into a production database.
-- =========================================================

SET NAMES utf8mb4;
USE roomease;
START TRANSACTION;

INSERT INTO users
    (user_id, email, username, password_hash, first_name, middle_name, last_name, phone_number, role, is_demo, is_active, deactivation_reason, created_at)
VALUES
    (1, 'superadmin@roomease.ph', 'superadmin', '$2y$10$zwzE7ELZ2eQL46I1Lu68xu3V1uBGLRNk3Q0VPtL2lFf5JkIlSAoKK', 'System', NULL, 'Administrator', '09000000000', 'super_admin', 1, 1, NULL, NOW() - INTERVAL 7680 HOUR),
    (2, 'maria@roomease.ph', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Maria', NULL, 'Santos', '09171234567', 'boarder', 1, 1, NULL, NOW() - INTERVAL 3840 HOUR),
    (3, 'juan@roomease.ph', NULL, '$2y$10$OWZNoMIv7Sq/IduY52PeCuAzJi7PXTcNJVTLmC0EvA7jyVAtjKT6e', 'Juan', NULL, 'Dela Cruz', '09187654321', 'landlord', 1, 1, NULL, NOW() - INTERVAL 5760 HOUR),
    (4, 'admin@roomease.ph', 'admin', '$2y$10$JM2RrwK/6hhuazj60PGr5uVXv.ADh07zYIvypHDAWcscbVPPdADHi', 'Grace', NULL, 'Villamor', '09205550101', 'administrator', 1, 1, NULL, NOW() - INTERVAL 7200 HOUR),
    (5, 'rosa@roomease.ph', NULL, '$2y$10$OWZNoMIv7Sq/IduY52PeCuAzJi7PXTcNJVTLmC0EvA7jyVAtjKT6e', 'Rosa', NULL, 'Villanueva', '09192223344', 'landlord', 1, 1, NULL, NOW() - INTERVAL 5040 HOUR),
    (6, 'ramon@roomease.ph', NULL, '$2y$10$OWZNoMIv7Sq/IduY52PeCuAzJi7PXTcNJVTLmC0EvA7jyVAtjKT6e', 'Ramon', NULL, 'Bautista', '09275550182', 'landlord', 1, 1, NULL, NOW() - INTERVAL 1080 HOUR),
    (7, 'john.reyes@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'John', NULL, 'Reyes', '09153001122', 'boarder', 1, 1, NULL, NOW() - INTERVAL 480 HOUR),
    (8, 'ana.cruz@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Ana', NULL, 'Cruz', '09164107788', 'boarder', 1, 1, NULL, NOW() - INTERVAL 840 HOUR),
    (9, 'luis.garcia@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Luis', NULL, 'Garcia', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 1680 HOUR),
    (10, 'carla.m@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Carla', NULL, 'Mendoza', '09178802211', 'boarder', 1, 0, 'Reported for sharing other boarders’ contact details.', NOW() - INTERVAL 2280 HOUR),
    (11, 'mark.villanueva@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Mark', NULL, 'Villanueva', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 866 HOUR),
    (12, 'joy.santiago@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Joy', NULL, 'Santiago', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 1082 HOUR),
    (13, 'paolo.ramos@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Paolo', NULL, 'Ramos', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 1274 HOUR),
    (14, 'grace.lim@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Grace', NULL, 'Lim', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 1538 HOUR),
    (15, 'kevin.tan@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Kevin', NULL, 'Tan', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 1802 HOUR),
    (16, 'liza.navarro@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Liza', NULL, 'Navarro', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 2090 HOUR),
    (17, 'rico.aquino@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Rico', NULL, 'Aquino', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 2402 HOUR),
    (18, 'bea.flores@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Bea', NULL, 'Flores', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 2618 HOUR),
    (19, 'jun.castillo@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Jun', NULL, 'Castillo', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 2978 HOUR),
    (20, 'ella.ramirez@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Ella', NULL, 'Ramirez', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 3362 HOUR),
    (21, 'nina.torres@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Nina', NULL, 'Torres', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 3674 HOUR),
    (22, 'arvin.dizon@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Arvin', NULL, 'Dizon', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 4010 HOUR),
    (23, 'mica.reyes@example.com', NULL, '$2y$10$dsKoKzhfiy3rd.84LNlSF.faZ6JU.aOfDWKrJMdFTFAYXR2okUSGu', 'Mica', NULL, 'Reyes', NULL, 'boarder', 1, 1, NULL, NOW() - INTERVAL 4322 HOUR);

INSERT INTO boarding_houses
    (boarding_house_id, landlord_id, name, address, area, moderation_status, rejection_reason, submitted_at, moderated_at, moderated_by, description, house_rules, curfew, minimum_stay_months, payment_methods, gender_policy, visitors_allowed, pets_allowed, cooking_allowed, latitude, longitude, views, created_by, created_at)
VALUES
    (1, 3, 'Sunrise Boarding House', '12 Rizal St., Poblacion Zone 3', 'Poblacion', 'approved', NULL, NOW() - INTERVAL 5280 HOUR, NOW() - INTERVAL 5232 HOUR, 4, 'Quiet two-storey house a short walk from the public market and jeepney terminal. Each room has its own study table, cabinet and window. Water and electricity are included up to a monthly limit.', 'Visitors in the lobby only, until 8 PM
Quiet hours from 10 PM to 6 AM
No smoking inside the house
Rent is due every 5th of the month', '10:00 PM', 5, 'Cash,GCash', 'any', 1, 0, 1, 10.6792, 124.8011, 342, 3, NOW() - INTERVAL 5280 HOUR),
    (2, 3, 'Riverside Dormitory', 'Purok 2, San Isidro (beside the river park)', 'San Isidro', 'pending', NULL, NOW() - INTERVAL 96 HOUR, NULL, NULL, 'Dorm-style rooms with bunk beds for 2–4 boarders. Shared kitchen and laundry area on the ground floor. Curfew at 10 PM.', 'Curfew at 10 PM sharp
Clean up the shared kitchen after use
No alcohol inside the dorm', '10:00 PM', 4, 'Cash', 'male', 0, 0, 1, 10.6668, 124.8052, 128, 3, NOW() - INTERVAL 96 HOUR),
    (3, 3, 'City View Boarding House', '45 Magsaysay Ave., Poblacion', 'Poblacion', 'approved', NULL, NOW() - INTERVAL 288 HOUR, NOW() - INTERVAL 216 HOUR, 4, 'Air-conditioned single rooms with private bathrooms on the upper floors, overlooking the town center. Ideal for working professionals and graduating students.', 'No cooking in the rooms; use the common pantry
Guests must sign the logbook
One month advance and one month deposit', NULL, 6, 'Cash,GCash,Bank transfer', 'any', 1, 0, 0, 10.6779, 124.7999, 276, 3, NOW() - INTERVAL 288 HOUR),
    (4, 5, 'Green Haven Residences', 'Brgy. Pangasugan, 5 min walk to VSU main gate', 'Near VSU', 'approved', NULL, NOW() - INTERVAL 4320 HOUR, NOW() - INTERVAL 4272 HOUR, 4, 'Student-friendly single rooms surrounded by trees, a few minutes from the VSU main gate. Common study lounge with fast Wi-Fi.', 'Female boarders only
Male visitors in the receiving area only
Quiet hours from 10 PM', '11:00 PM', 5, 'Cash,GCash', 'female', 1, 0, 1, 10.7425, 124.7969, 301, 5, NOW() - INTERVAL 4320 HOUR),
    (5, 5, 'VSU Gate Bedspace', 'Highway, Brgy. Guadalupe, across VSU', 'Near VSU', 'approved', NULL, NOW() - INTERVAL 3600 HOUR, NOW() - INTERVAL 3552 HOUR, 4, 'Affordable bedspace for students. Four beds per room, shared bathrooms on each floor.', 'Lockers are provided; bring your own padlock
Lights off in the rooms by 11 PM', '10:00 PM', 4, 'Cash', 'male', 0, 0, 0, 10.7462, 124.7958, 219, 5, NOW() - INTERVAL 3600 HOUR),
    (6, 6, 'Baybay Central Lodging', '8 Bonifacio St., City Center', 'Baybay City Center', 'approved', NULL, NOW() - INTERVAL 2880 HOUR, NOW() - INTERVAL 2832 HOUR, 4, 'Fully furnished rooms near banks, malls and the city hall. Includes weekly cleaning of common areas.', 'Small pets allowed with the owner’s approval
Weekly cleaning of common areas is included', NULL, 3, 'Cash,GCash,Maya,Bank transfer', 'any', 1, 1, 1, 10.6838, 124.8004, 187, 6, NOW() - INTERVAL 2880 HOUR),
    (7, 6, 'Seaside Boarding House', 'Coastal Rd., San Isidro', 'San Isidro', 'approved', NULL, NOW() - INTERVAL 4800 HOUR, NOW() - INTERVAL 4752 HOUR, 4, 'Breezy shared rooms a block from the shoreline. Shared kitchen with refrigerator and rice cooker.', 'Two boarders per room
Label your food in the shared refrigerator', '10:30 PM', 4, 'Cash,GCash', 'any', 1, 0, 1, 10.6655, 124.7988, 96, 6, NOW() - INTERVAL 4800 HOUR),
    (8, 6, 'Poblacion Student Inn', '3 Mabini St., Poblacion', 'Poblacion', 'approved', NULL, NOW() - INTERVAL 2160 HOUR, NOW() - INTERVAL 2112 HOUR, 4, 'Two-person rooms with individual study desks. Near schools, eateries and printing shops.', 'Female boarders only
No cooking in the rooms
Study area open until midnight', '10:00 PM', 5, 'Cash,GCash', 'female', 0, 0, 0, 10.6801, 124.8024, 154, 6, NOW() - INTERVAL 2160 HOUR),
    (9, 6, 'Mountain View Bedspace', 'Brgy. Gabas, along the national highway', 'Near VSU', 'pending', NULL, NOW() - INTERVAL 24 HOUR, NULL, NULL, 'New bedspace with a view of the mountains, a short tricycle ride to VSU. Four beds per room with individual lockers.', 'Lockers provided
Quiet hours from 10 PM', '10:00 PM', 4, 'Cash,GCash', 'any', 0, 0, 1, 10.7398, 124.7991, 0, 6, NOW() - INTERVAL 24 HOUR),
    (10, 5, 'Kalinaw Boarding House', 'Poblacion', 'Poblacion', 'rejected', 'Please add the full street address and at least one photo of a room, so boarders know what to expect.', NOW() - INTERVAL 72 HOUR, NOW() - INTERVAL 48 HOUR, 4, 'Quiet rooms near the plaza.', NULL, NULL, NULL, 'Cash', 'any', NULL, NULL, NULL, 10.6808, 124.8017, 0, 5, NOW() - INTERVAL 72 HOUR);

INSERT INTO rooms
    (room_id, boarding_house_id, name, room_type_id, monthly_rent, capacity, slots_taken, is_open, created_by, created_at)
VALUES
    (1, 1, 'Room 1', 1, 3000, 1, 0, 1, 3, NOW() - INTERVAL 5280 HOUR),
    (2, 1, 'Room 2', 1, 3000, 1, 0, 1, 3, NOW() - INTERVAL 5280 HOUR),
    (3, 1, 'Room 3', 1, 3000, 1, 1, 1, 3, NOW() - INTERVAL 5280 HOUR),
    (4, 1, 'Room 4', 1, 3000, 1, 1, 1, 3, NOW() - INTERVAL 5280 HOUR),
    (5, 1, 'Room 5', 1, 3000, 1, 1, 1, 3, NOW() - INTERVAL 5280 HOUR),
    (6, 2, 'Room 1', 5, 2500, 6, 4, 1, 3, NOW() - INTERVAL 96 HOUR),
    (7, 2, 'Room 2', 5, 2500, 6, 5, 1, 3, NOW() - INTERVAL 96 HOUR),
    (8, 2, 'Room 3', 5, 2500, 6, 5, 1, 3, NOW() - INTERVAL 96 HOUR),
    (9, 2, 'Room 4', 5, 2500, 6, 6, 1, 3, NOW() - INTERVAL 96 HOUR),
    (10, 2, 'Room 5', 5, 2500, 6, 6, 1, 3, NOW() - INTERVAL 96 HOUR),
    (11, 2, 'Room 6', 5, 2500, 6, 6, 1, 3, NOW() - INTERVAL 96 HOUR),
    (12, 2, 'Room 7', 5, 2500, 6, 6, 1, 3, NOW() - INTERVAL 96 HOUR),
    (13, 2, 'Room 8', 5, 2500, 6, 6, 1, 3, NOW() - INTERVAL 96 HOUR),
    (14, 3, 'Room 1', 1, 3500, 1, 0, 1, 3, NOW() - INTERVAL 288 HOUR),
    (15, 3, 'Room 2', 1, 3500, 1, 1, 1, 3, NOW() - INTERVAL 288 HOUR),
    (16, 3, 'Room 3', 1, 3500, 1, 1, 1, 3, NOW() - INTERVAL 288 HOUR),
    (17, 3, 'Room 4', 1, 3500, 1, 1, 1, 3, NOW() - INTERVAL 288 HOUR),
    (18, 4, 'Room 1', 1, 2800, 1, 0, 1, 5, NOW() - INTERVAL 4320 HOUR),
    (19, 4, 'Room 2', 1, 2800, 1, 0, 1, 5, NOW() - INTERVAL 4320 HOUR),
    (20, 4, 'Room 3', 1, 2800, 1, 0, 1, 5, NOW() - INTERVAL 4320 HOUR),
    (21, 4, 'Room 4', 1, 2800, 1, 0, 1, 5, NOW() - INTERVAL 4320 HOUR),
    (22, 4, 'Room 5', 1, 2800, 1, 1, 1, 5, NOW() - INTERVAL 4320 HOUR),
    (23, 4, 'Room 6', 1, 2800, 1, 1, 1, 5, NOW() - INTERVAL 4320 HOUR),
    (24, 4, 'Room 7', 1, 2800, 1, 1, 1, 5, NOW() - INTERVAL 4320 HOUR),
    (25, 4, 'Room 8', 1, 2800, 1, 1, 1, 5, NOW() - INTERVAL 4320 HOUR),
    (26, 4, 'Room 9', 1, 2800, 1, 1, 1, 5, NOW() - INTERVAL 4320 HOUR),
    (27, 4, 'Room 10', 1, 2800, 1, 1, 1, 5, NOW() - INTERVAL 4320 HOUR),
    (28, 5, 'Room 1', 4, 1500, 4, 1, 1, 5, NOW() - INTERVAL 3600 HOUR),
    (29, 5, 'Room 2', 4, 1500, 4, 2, 1, 5, NOW() - INTERVAL 3600 HOUR),
    (30, 5, 'Room 3', 4, 1500, 4, 4, 1, 5, NOW() - INTERVAL 3600 HOUR),
    (31, 5, 'Room 4', 4, 1500, 4, 4, 1, 5, NOW() - INTERVAL 3600 HOUR),
    (32, 5, 'Room 5', 4, 1500, 4, 4, 1, 5, NOW() - INTERVAL 3600 HOUR),
    (33, 5, 'Room 6', 4, 1500, 4, 4, 1, 5, NOW() - INTERVAL 3600 HOUR),
    (34, 6, 'Room 1', 2, 4000, 1, 0, 1, 6, NOW() - INTERVAL 2880 HOUR),
    (35, 6, 'Room 2', 2, 4000, 1, 1, 1, 6, NOW() - INTERVAL 2880 HOUR),
    (36, 6, 'Room 3', 2, 4000, 1, 1, 1, 6, NOW() - INTERVAL 2880 HOUR),
    (37, 6, 'Room 4', 2, 4000, 1, 1, 1, 6, NOW() - INTERVAL 2880 HOUR),
    (38, 6, 'Room 5', 2, 4000, 1, 1, 1, 6, NOW() - INTERVAL 2880 HOUR),
    (39, 6, 'Room 6', 2, 4000, 1, 1, 1, 6, NOW() - INTERVAL 2880 HOUR),
    (40, 7, 'Room 1', 3, 2000, 2, 2, 1, 6, NOW() - INTERVAL 4800 HOUR),
    (41, 7, 'Room 2', 3, 2000, 2, 2, 1, 6, NOW() - INTERVAL 4800 HOUR),
    (42, 7, 'Room 3', 3, 2000, 2, 2, 1, 6, NOW() - INTERVAL 4800 HOUR),
    (43, 7, 'Room 4', 3, 2000, 2, 2, 1, 6, NOW() - INTERVAL 4800 HOUR),
    (44, 7, 'Room 5', 3, 2000, 2, 2, 1, 6, NOW() - INTERVAL 4800 HOUR),
    (45, 8, 'Room 1', 3, 2200, 2, 0, 1, 6, NOW() - INTERVAL 2160 HOUR),
    (46, 8, 'Room 2', 3, 2200, 2, 0, 1, 6, NOW() - INTERVAL 2160 HOUR),
    (47, 8, 'Room 3', 3, 2200, 2, 1, 1, 6, NOW() - INTERVAL 2160 HOUR),
    (48, 8, 'Room 4', 3, 2200, 2, 2, 1, 6, NOW() - INTERVAL 2160 HOUR),
    (49, 8, 'Room 5', 3, 2200, 2, 2, 1, 6, NOW() - INTERVAL 2160 HOUR),
    (50, 8, 'Room 6', 3, 2200, 2, 2, 1, 6, NOW() - INTERVAL 2160 HOUR),
    (51, 8, 'Room 7', 3, 2200, 2, 2, 1, 6, NOW() - INTERVAL 2160 HOUR),
    (52, 9, 'Room 1', 4, 1800, 4, 0, 1, 6, NOW() - INTERVAL 24 HOUR),
    (53, 9, 'Room 2', 4, 1800, 4, 0, 1, 6, NOW() - INTERVAL 24 HOUR),
    (54, 9, 'Room 3', 4, 1800, 4, 1, 1, 6, NOW() - INTERVAL 24 HOUR),
    (55, 9, 'Room 4', 4, 1800, 4, 1, 1, 6, NOW() - INTERVAL 24 HOUR),
    (56, 9, 'Room 5', 4, 1800, 4, 1, 1, 6, NOW() - INTERVAL 24 HOUR),
    (57, 9, 'Room 6', 4, 1800, 4, 1, 1, 6, NOW() - INTERVAL 24 HOUR),
    (58, 10, 'Room 1', 1, 2400, 1, 0, 1, 5, NOW() - INTERVAL 72 HOUR),
    (59, 10, 'Room 2', 1, 2400, 1, 0, 1, 5, NOW() - INTERVAL 72 HOUR),
    (60, 10, 'Room 3', 1, 2400, 1, 0, 1, 5, NOW() - INTERVAL 72 HOUR);

-- Sample move-in charges for demo rooms. NULL means the landlord hasn't specified the amount.
UPDATE rooms SET move_in_advance = 3000, move_in_deposit = 3000, move_in_fees = 0 WHERE room_id = 1;
UPDATE rooms SET move_in_advance = 3000, move_in_deposit = 0, move_in_fees = 250.50 WHERE room_id = 2;
UPDATE rooms SET move_in_advance = 3500, move_in_deposit = NULL, move_in_fees = 0 WHERE room_id = 14;
UPDATE rooms SET move_in_advance = 2800, move_in_deposit = 0, move_in_fees = 0 WHERE room_id = 18;

INSERT INTO boarding_house_amenities
    (boarding_house_id, amenity_id)
VALUES
    (1, 1),
    (1, 2),
    (1, 7),
    (2, 1),
    (2, 4),
    (2, 6),
    (3, 2),
    (3, 3),
    (3, 5),
    (4, 1),
    (4, 2),
    (4, 5),
    (4, 7),
    (5, 1),
    (5, 4),
    (6, 1),
    (6, 2),
    (6, 3),
    (6, 8),
    (7, 1),
    (7, 6),
    (7, 4),
    (8, 1),
    (8, 5),
    (8, 7),
    (9, 1),
    (9, 4),
    (9, 5),
    (10, 1);

INSERT INTO boarding_house_utilities
    (boarding_house_id, utility_id, billing_policy)
VALUES
    (1, 1, 'Included in rent'),
    (1, 2, 'Included up to ₱300 a month'),
    (1, 4, 'Included'),
    (2, 1, 'Included in rent'),
    (2, 2, 'Split equally among roommates'),
    (2, 5, 'Bring your own tank'),
    (3, 1, 'Included in rent'),
    (3, 2, 'Sub-metered, about ₱12 per kWh'),
    (3, 4, 'Included'),
    (3, 3, 'Included'),
    (4, 1, 'Included in rent'),
    (4, 2, 'Sub-metered'),
    (4, 4, 'Included'),
    (5, 1, 'Included in rent'),
    (5, 2, 'Included in rent'),
    (6, 1, 'Included in rent'),
    (6, 2, 'Own meter, paid to the electric cooperative'),
    (6, 4, 'Included'),
    (6, 3, 'Included'),
    (7, 1, 'Included in rent'),
    (7, 2, 'Split between roommates'),
    (8, 1, 'Included in rent'),
    (8, 2, 'Included up to ₱250 a month'),
    (8, 4, 'Included'),
    (9, 1, 'Included in rent'),
    (9, 2, 'Included up to ₱200 a month');

INSERT INTO favorites
    (user_id, boarding_house_id)
VALUES
    (2, 1),
    (2, 3);

INSERT INTO reservations
    (reservation_id, room_id, boarder_id, move_in_date, message, status, landlord_note, decided_at, created_by, created_at)
VALUES
    (1, 1, 2, CURDATE() + INTERVAL 30 DAY, 'Hi! I’m an incoming 2nd year student at VSU. Is the room available next month?', 'pending', NULL, NULL, 2, NOW() - INTERVAL 49 HOUR),
    (2, 40, 2, CURDATE() + INTERVAL 10 DAY, NULL, 'declined', 'Sorry, the last slot was taken the day before your request.', NOW() - INTERVAL 120 HOUR, 2, NOW() - INTERVAL 145 HOUR),
    (3, 6, 7, CURDATE() + INTERVAL 14 DAY, NULL, 'pending', NULL, NULL, 7, NOW() - INTERVAL 73 HOUR),
    (4, 14, 8, CURDATE() - INTERVAL 1 DAY, NULL, 'accepted', NULL, NOW() - INTERVAL 121 HOUR, 8, NOW() - INTERVAL 121 HOUR),
    (5, 1, 9, CURDATE() - INTERVAL 2 DAY, NULL, 'accepted', NULL, NOW() - INTERVAL 193 HOUR, 9, NOW() - INTERVAL 193 HOUR),
    (6, 6, 10, CURDATE() - INTERVAL 5 DAY, NULL, 'accepted', NULL, NOW() - INTERVAL 289 HOUR, 10, NOW() - INTERVAL 289 HOUR),
    (7, 14, 11, CURDATE() - INTERVAL 14 DAY, NULL, 'accepted', NULL, NOW() - INTERVAL 577 HOUR, 11, NOW() - INTERVAL 577 HOUR),
    (8, 1, 12, CURDATE() - INTERVAL 23 DAY, NULL, 'declined', NULL, NOW() - INTERVAL 793 HOUR, 12, NOW() - INTERVAL 793 HOUR),
    (9, 6, 13, CURDATE() - INTERVAL 31 DAY, NULL, 'accepted', NULL, NOW() - INTERVAL 985 HOUR, 13, NOW() - INTERVAL 985 HOUR),
    (10, 14, 14, CURDATE() - INTERVAL 42 DAY, NULL, 'cancelled', NULL, NOW() - INTERVAL 1249 HOUR, 14, NOW() - INTERVAL 1249 HOUR),
    (11, 1, 15, CURDATE() - INTERVAL 53 DAY, NULL, 'accepted', NULL, NOW() - INTERVAL 1513 HOUR, 15, NOW() - INTERVAL 1513 HOUR),
    (12, 6, 16, CURDATE() - INTERVAL 65 DAY, NULL, 'declined', NULL, NOW() - INTERVAL 1801 HOUR, 16, NOW() - INTERVAL 1801 HOUR),
    (13, 1, 17, CURDATE() - INTERVAL 78 DAY, NULL, 'accepted', NULL, NOW() - INTERVAL 2113 HOUR, 17, NOW() - INTERVAL 2113 HOUR),
    (14, 14, 18, CURDATE() - INTERVAL 87 DAY, NULL, 'accepted', NULL, NOW() - INTERVAL 2329 HOUR, 18, NOW() - INTERVAL 2329 HOUR),
    (15, 6, 19, CURDATE() - INTERVAL 102 DAY, NULL, 'accepted', NULL, NOW() - INTERVAL 2689 HOUR, 19, NOW() - INTERVAL 2689 HOUR),
    (16, 1, 20, CURDATE() - INTERVAL 118 DAY, NULL, 'cancelled', NULL, NOW() - INTERVAL 3073 HOUR, 20, NOW() - INTERVAL 3073 HOUR),
    (17, 14, 21, CURDATE() - INTERVAL 131 DAY, NULL, 'accepted', NULL, NOW() - INTERVAL 3385 HOUR, 21, NOW() - INTERVAL 3385 HOUR),
    (18, 6, 22, CURDATE() - INTERVAL 145 DAY, NULL, 'declined', NULL, NOW() - INTERVAL 3721 HOUR, 22, NOW() - INTERVAL 3721 HOUR),
    (19, 1, 23, CURDATE() - INTERVAL 158 DAY, NULL, 'accepted', NULL, NOW() - INTERVAL 4033 HOUR, 23, NOW() - INTERVAL 4033 HOUR),
    (20, 18, 2, CURDATE() - INTERVAL 140 DAY, NULL, 'accepted', NULL, NOW() - INTERVAL 3601 HOUR, 2, NOW() - INTERVAL 3601 HOUR);

-- Maria's past Green Haven stay can be reviewed after checkout.
INSERT INTO room_stays (reservation_id, moved_in_at, moved_out_at)
VALUES (20, NOW() - INTERVAL 140 DAY, NOW() - INTERVAL 60 DAY);

INSERT INTO reviews
    (boarding_house_id, boarder_id, reviewer_name, rating, comment, landlord_reply, replied_at, created_at)
VALUES
    (1, 9, 'Luis Garcia', 5, 'Clean rooms and the owner responds quickly. Walking distance to the market and the jeepney terminal.', 'Thank you, Luis! Glad you’re settling in well.', NOW() - INTERVAL 0 HOUR, NOW() - INTERVAL 24 HOUR),
    (1, 15, 'Kevin Tan', 4, 'Quiet place to study. Water pressure is a bit weak in the early morning though.', NULL, NULL, NOW() - INTERVAL 960 HOUR),
    (1, 17, 'Rico Aquino', 5, 'Felt safe here: CCTV in the hallway and the gate is locked at night.', NULL, NULL, NOW() - INTERVAL 1680 HOUR),
    (2, 13, 'Paolo Ramos', 4, 'Affordable, and the shared kitchen is a big plus for students on a budget.', NULL, NULL, NOW() - INTERVAL 720 HOUR),
    (2, 19, 'Jun Castillo', 3, 'Okay for the price, but the 10 PM curfew is strict.', NULL, NULL, NOW() - INTERVAL 2160 HOUR),
    (3, 8, 'Ana Cruz', 5, 'The aircon and private CR are worth it. Great view of the town at night.', NULL, NULL, NOW() - INTERVAL 12 HOUR),
    (3, 11, 'Mark Villanueva', 5, 'The landlord is kind and fixes things fast.', NULL, NULL, NOW() - INTERVAL 480 HOUR),
    (3, 18, 'Bea Flores', 4, 'Very comfortable. A bit noisy on weekends because of the street below.', NULL, NULL, NOW() - INTERVAL 1920 HOUR),
    (4, NULL, 'Kim Alvarez', 5, 'Five minutes to VSU and the Wi-Fi in the study lounge is fast.', NULL, NULL, NOW() - INTERVAL 360 HOUR),
    (4, NULL, 'Rhea Bautista', 4, 'Lots of trees around, very relaxing after classes.', NULL, NULL, NOW() - INTERVAL 1080 HOUR),
    (4, NULL, 'Jomar Lee', 4, 'Rooms are on the small side but always clean.', NULL, NULL, NOW() - INTERVAL 2280 HOUR),
    (5, NULL, 'Carlo Mendoza', 4, 'Cheapest option near the gate. Good for freshmen.', NULL, NULL, NOW() - INTERVAL 600 HOUR),
    (5, NULL, 'Andrea Uy', 3, 'Gets crowded during exams, so bring earplugs.', NULL, NULL, NOW() - INTERVAL 1440 HOUR),
    (6, NULL, 'Patrick Go', 5, 'Near the banks and malls, very convenient if you work in the city.', NULL, NULL, NOW() - INTERVAL 432 HOUR),
    (6, NULL, 'Shiela Ramos', 4, 'A bit pricey but fully furnished and well maintained.', NULL, NULL, NOW() - INTERVAL 1200 HOUR),
    (7, NULL, 'Leo Bautista', 4, 'The sea breeze at night means you barely need a fan.', NULL, NULL, NOW() - INTERVAL 840 HOUR),
    (7, NULL, 'Camille Tan', 4, 'Shared kitchen is clean and well kept.', NULL, NULL, NOW() - INTERVAL 1584 HOUR),
    (8, NULL, 'Ivy Morales', 5, 'My roommate and I each have our own desk. Perfect for students.', NULL, NULL, NOW() - INTERVAL 288 HOUR),
    (8, NULL, 'Dan Ocampo', 4, 'Close to printing shops and eateries.', NULL, NULL, NOW() - INTERVAL 1392 HOUR);

INSERT INTO conversations
    (conversation_id, boarding_house_id, boarder_id, landlord_id, boarder_last_read, landlord_last_read, created_at)
VALUES
    (1, 1, 2, 3, NOW() - INTERVAL 49 HOUR, NOW() - INTERVAL 1 HOUR, NOW() - INTERVAL 51 HOUR),
    (2, 2, 7, 3, NOW() - INTERVAL 3 HOUR, NOW() - INTERVAL 24 HOUR, NOW() - INTERVAL 3 HOUR);

INSERT INTO messages
    (conversation_id, sender_id, body, created_at)
VALUES
    (1, 2, 'Hi po! Is the single room still available for next month?', NOW() - INTERVAL 51 HOUR),
    (1, 3, 'Hello Maria! Yes, we still have 2 rooms open. You’re welcome to visit this weekend.', NOW() - INTERVAL 44 HOUR),
    (1, 3, 'Water and electricity are included up to ₱300 a month, by the way.', NOW() - INTERVAL 43 HOUR),
    (2, 7, 'Good evening sir, is there a curfew in the dorm?', NOW() - INTERVAL 3 HOUR);

-- What each demo account was told about the requests and reviews above.
INSERT INTO notifications
    (user_id, title, body, link, is_read, created_at)
VALUES
    (3, 'New reservation request', 'Maria Santos wants Room 1 at Sunrise Boarding House.', '/landlord/reservations', 0, NOW() - INTERVAL 49 HOUR),
    (3, 'New reservation request', 'John Reyes wants Room 1 at Riverside Dormitory.', '/landlord/reservations', 0, NOW() - INTERVAL 73 HOUR),
    (3, 'Listing approved', 'City View Boarding House is now live. Boarders can find it, save it and request a room.', '/landlord/listings/3', 1, NOW() - INTERVAL 216 HOUR),
    (2, 'Reservation declined', 'Seaside Boarding House declined your request: “Sorry, the last slot was taken the day before your request.” You can look for another room.', '/boarder/reservations', 1, NOW() - INTERVAL 120 HOUR),
    (5, 'Listing needs changes', 'Kalinaw Boarding House: Please add the full street address and at least one photo of a room, so boarders know what to expect.', '/landlord/listings/10', 0, NOW() - INTERVAL 48 HOUR),
    (3, 'New review', 'Luis Garcia rated Sunrise Boarding House 5 out of 5.', '/landlord/listings/1', 1, NOW() - INTERVAL 24 HOUR);

INSERT INTO contact_messages
    (name, email, topic, message, is_read, created_at)
VALUES
    ('Paolo Ramos', 'paolo.ramos@example.com', 'A listing is wrong', 'The rent shown for Seaside Boarding House seems outdated. The landlord told me it is now ₱2,300.', 0, NOW() - INTERVAL 5 HOUR),
    ('Liza Navarro', 'liza.n@example.com', 'My account', 'How do I change the email address on my account?', 1, NOW() - INTERVAL 72 HOUR);

INSERT INTO audit_logs
    (actor_id, actor_role, action, target_type, target_id, target_label, detail, created_at)
VALUES
    (4, 'administrator', 'user.created', 'user', 6, 'Ramon Bautista', NULL, NOW() - INTERVAL 1080 HOUR),
    (4, 'administrator', 'user.deactivated', 'user', 10, 'Carla Mendoza', 'Reported for sharing other boarders’ contact details.', NOW() - INTERVAL 720 HOUR),
    (4, 'administrator', 'listing.approved', 'listing', 3, 'City View Boarding House', NULL, NOW() - INTERVAL 216 HOUR),
    (3, 'landlord', 'reservation.approved', 'reservation', NULL, 'Ana Cruz · City View Boarding House', NULL, NOW() - INTERVAL 120 HOUR),
    (3, 'landlord', 'listing.submitted', 'listing', 2, 'Riverside Dormitory', NULL, NOW() - INTERVAL 96 HOUR),
    (5, 'landlord', 'listing.submitted', 'listing', 10, 'Kalinaw Boarding House', NULL, NOW() - INTERVAL 72 HOUR),
    (4, 'administrator', 'listing.rejected', 'listing', 10, 'Kalinaw Boarding House', 'Please add the full street address and at least one photo of a room.', NOW() - INTERVAL 48 HOUR),
    (6, 'landlord', 'listing.submitted', 'listing', 9, 'Mountain View Bedspace', NULL, NOW() - INTERVAL 24 HOUR);

COMMIT;
