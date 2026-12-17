#!/usr/bin/env bash
# Test only inside a disposable MariaDB container. Needs the pre-merge main in local history.
set -euo pipefail
cd "$(dirname "$0")/.."
base=6328c958e66cb3617e87aa2b2e2c8c5942b6ad9e
git cat-file -e "$base:database/roomease.sql"
if grep -Ei 'information_schema|(^|[[:space:]])(prepare|execute|deallocate)[[:space:]]' database/upgrade-{room-options,tailwind}.sql; then
  echo 'Hosting upgrades must use only the selected application database and plain SQL.' >&2
  exit 1
fi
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
# The importer has no global privileges. Only the test fixture uses root.
query <<'SQL'
CREATE USER 'importer'@'localhost';
GRANT SELECT, CREATE, ALTER, INSERT, REFERENCES ON roomease.* TO 'importer'@'localhost';
SQL
upgrade() {
  docker exec -i "$db" mariadb -N -uimporter roomease
}
before=$(data_hash)
docker exec "$db" sh -ec 'mariadb-dump -uroot --single-transaction roomease > /tmp/fixture.sql
  mariadb -uroot -e "CREATE DATABASE restored"
  mariadb -uroot restored < /tmp/fixture.sql'
restored=$(docker exec "$db" mariadb-dump -uroot --no-create-info --skip-comments --compact --order-by-primary restored | sha256sum)
[[ "$before" == "$restored" ]]
echo 'PASS restore matches the original main fixture'
result=$(upgrade < database/upgrade-tailwind.sql)
[[ "$(wc -l <<< "$result")" == 16 ]]
echo 'PASS verification shows all 16 expected fields using an application-only account'
[[ "$(data_hash)" == "$before" ]]
[[ "$(query -e 'SELECT COUNT(*) FROM reservation_terms')" == 0 ]]
echo 'PASS upgrade preserves all original rows and does not invent quotes'
query <<'SQL'
INSERT INTO reservation_terms (reservation_id,monthly_rent,move_in_fees)
SELECT MIN(reservation_id),1234.00,0 FROM reservations;
INSERT INTO user_appearance (user_id,themeMode,colorTheme)
SELECT MIN(user_id),'dark','rose' FROM users;
SQL
upgrade < database/upgrade-tailwind.sql >/dev/null
[[ "$(data_hash)" == "$before" ]]
[[ "$(query -e "SELECT COUNT(*) FROM reservation_terms WHERE monthly_rent=1234 AND move_in_fees=0")" == 1 ]]
[[ "$(query -e "SELECT COUNT(*) FROM user_appearance WHERE themeMode='dark' AND colorTheme='rose'")" == 1 ]]
echo 'PASS repeated upgrade keeps saved appearance and original prices'
# Simulate a host that only applied part of the older room upgrade.
query -e "UPDATE rooms SET move_in_deposit=678.90; ALTER TABLE rooms DROP COLUMN availability_confirmed_at, DROP COLUMN move_in_fees"
upgrade < database/upgrade-tailwind.sql >/dev/null
[[ "$(query -e 'SELECT COUNT(*) FROM rooms WHERE move_in_deposit <> 678.90 OR move_in_deposit IS NULL OR availability_confirmed_at IS NOT NULL OR move_in_fees IS NOT NULL')" == 0 ]]
echo 'PASS older installation gains only the missing columns'
# Simulate a previous import that created just one table and a client that strips
# MariaDB executable comments. All previous-main columns are already present.
query -e "DROP TABLE user_appearance"
sed '/^\/\*M!/,/^\*\//d' database/upgrade-tailwind.sql | upgrade >/dev/null
[[ "$(query -e 'SELECT COUNT(*) FROM user_appearance')" == 0 ]]
[[ "$(query -e 'SELECT COUNT(*) FROM reservation_terms WHERE monthly_rent=1234')" == 1 ]]
echo 'PASS partial import completed with the existing reservation quote intact'
query -e 'ALTER TABLE rooms DROP COLUMN move_in_advance'
upgrade < database/upgrade-room-options.sql >/dev/null
upgrade < database/upgrade-room-options.sql >/dev/null
[[ "$(query -e 'SELECT COUNT(*) FROM rooms WHERE move_in_advance IS NOT NULL OR move_in_deposit <> 678.90 OR move_in_deposit IS NULL')" == 0 ]]
echo 'PASS standalone MariaDB room repair is repeatable'
