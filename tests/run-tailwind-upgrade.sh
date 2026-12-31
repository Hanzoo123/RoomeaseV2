#!/usr/bin/env bash
# Test only inside a disposable MariaDB container. Needs the pre-merge main in local history.
set -euo pipefail
cd "$(dirname "$0")/.."
base=6328c958e66cb3617e87aa2b2e2c8c5942b6ad9e
git cat-file -e "$base:database/roomease.sql"
db=$(docker run -d --rm --network none --tmpfs /var/lib/mysql -e MARIADB_ALLOW_EMPTY_ROOT_PASSWORD=1 mariadb:11.4)
trap 'docker stop "$db" >/dev/null' EXIT
for ((i=0;i<90;i++)); do
  if docker exec "$db" healthcheck.sh --connect --innodb_initialized >/dev/null 2>&1; then break; fi
  sleep 1
done
query() { docker exec -i "$db" mariadb -N -uroot roomease "$@"; }
data_hash() {
  docker exec "$db" mariadb-dump -uroot --no-create-info --skip-comments --compact --order-by-primary \
    --ignore-table=roomease.reservation_terms --ignore-table=roomease.user_appearance roomease | sha256sum
}
git show "$base:database/roomease.sql" | docker exec -i "$db" mariadb -uroot
git show "$base:database/demo-data.sql" | query
before=$(data_hash)
docker exec "$db" sh -ec 'mariadb-dump -uroot --single-transaction roomease > /tmp/fixture.sql
  mariadb -uroot -e "CREATE DATABASE restored"
  mariadb -uroot restored < /tmp/fixture.sql'
restored=$(docker exec "$db" mariadb-dump -uroot --no-create-info --skip-comments --compact --order-by-primary restored | sha256sum)
[[ "$before" == "$restored" ]]
echo 'PASS restore matches the original main fixture'
query < database/upgrade-tailwind.sql
[[ "$(data_hash)" == "$before" ]]
[[ "$(query -e 'SELECT COUNT(*) FROM reservation_terms')" == 0 ]]
echo 'PASS upgrade preserves all original rows and does not invent quotes'
query <<'SQL'
INSERT INTO reservation_terms (reservation_id,monthly_rent,move_in_fees)
SELECT MIN(reservation_id),1234.00,0 FROM reservations;
INSERT INTO user_appearance (user_id,themeMode,colorTheme)
SELECT MIN(user_id),'dark','rose' FROM users;
SQL
query < database/upgrade-tailwind.sql >/dev/null
[[ "$(data_hash)" == "$before" ]]
[[ "$(query -e "SELECT COUNT(*) FROM reservation_terms WHERE monthly_rent=1234 AND move_in_fees=0")" == 1 ]]
[[ "$(query -e "SELECT COUNT(*) FROM user_appearance WHERE themeMode='dark' AND colorTheme='rose'")" == 1 ]]
echo 'PASS repeated upgrade keeps saved appearance and original prices'
# Simulate a host that only applied part of the older room upgrade.
query -e "UPDATE rooms SET move_in_deposit=678.90; ALTER TABLE rooms DROP COLUMN availability_confirmed_at, DROP COLUMN move_in_fees"
query < database/upgrade-tailwind.sql >/dev/null
[[ "$(query -e 'SELECT COUNT(*) FROM rooms WHERE move_in_deposit <> 678.90 OR move_in_deposit IS NULL OR availability_confirmed_at IS NOT NULL OR move_in_fees IS NOT NULL')" == 0 ]]
echo 'PASS older installation gains only the missing columns'
