#!/usr/bin/env bash
# Builds a local test stack. All account data, sessions and captured mail are disposable.
set -euo pipefail
project=$(cd "$(dirname "$0")/.." && pwd)
fixture=$(mktemp -d)
db_id=
api_id=
cleanup() {
  if [[ -n $api_id ]]; then docker stop "$api_id" >/dev/null; fi
  if [[ -n $db_id ]]; then docker stop "$db_id" >/dev/null; fi
  rm -rf -- "$fixture"
}
trap cleanup EXIT

cat >"$fixture/Dockerfile" <<'EOF'
FROM php:8.3-cli
RUN docker-php-ext-install pdo_mysql
EOF
image=$(docker build -q "$fixture")
db_id=$(docker run -d --rm --network none --tmpfs /var/lib/mysql \
  -e MARIADB_ALLOW_EMPTY_ROOT_PASSWORD=1 mariadb:11.4 --bind-address=127.0.0.1)
for ((i=0; i<90; i++)); do
  if docker exec "$db_id" healthcheck.sh --connect --innodb_initialized >/dev/null 2>&1; then break; fi
  sleep 1
done
docker exec -i "$db_id" mariadb -uroot < "$project/database/roomease.sql"

cat >"$fixture/router.php" <<'PHP'
<?php
// Simulate Apache's root and subfolder rewrites without a frontend build.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
putenv('ROOMEASE_MAINTENANCE=' . (isset($_GET['fixtureMaintenance']) ? '1' : '0'));
if (!str_starts_with($path, '/backend/api/')) {
  if (isset($_GET['fixtureOffline'])) putenv('ROOMEASE_DB_NAME=missing_fixture_database');
  $_SERVER['SCRIPT_NAME'] = (str_starts_with($path, '/sub/') ? '/sub/' : '/') . 'index.php';
  require '/app/index.php';
  return;
}
$_SERVER['SCRIPT_NAME'] = '/backend/api/index.php';
require '/app/backend/api/index.php';
PHP
cat >"$fixture/mail.php" <<'PHP'
<?php
function mail_enabled() { return false; } // Decision emails are disabled in this fixture.
function send_mail($to, $subject, $text, $html = null)
{
  return file_put_contents('/tmp/qa-mail', json_encode([$to, $subject, $text]) . "\n", FILE_APPEND | LOCK_EX) !== false;
}
PHP
api_id=$(docker run -d --rm --network "container:$db_id" --user "$(id -u):$(id -g)" \
  --tmpfs /app/backend/uploads:mode=1777 -v "$project/backend:/app/backend:ro" -v "$project/tests:/app/tests:ro" -v "$fixture/router.php:/tmp/router.php:ro" \
  --tmpfs /app/dist:mode=1777 -v "$project/index.php:/app/index.php:ro" -v "$project/page-routes.json:/app/page-routes.json:ro" \
  -v "$fixture/mail.php:/app/backend/lib/mailer.php:ro" \
  -e PHP_CLI_SERVER_WORKERS=4 -e ROOMEASE_ENV=production -e ROOMEASE_DB_HOST=127.0.0.1 \
  -e ROOMEASE_DB_NAME=roomease -e ROOMEASE_DB_USER=root \
  "$image" php -S 127.0.0.1:9080 /tmp/router.php)
docker exec "$api_id" php /app/tests/password-reset-response.test.php
docker exec "$api_id" curl --noproxy '*' --retry 5 --retry-connrefused -fsS -o /dev/null http://127.0.0.1:9080/backend/api/auth/me
docker exec "$api_id" php /app/tests/account-security.test.php
docker exec "$api_id" php /app/tests/avatar-storage.test.php
docker exec "$api_id" php /app/tests/booking-inventory.test.php
docker exec "$api_id" php /app/tests/listing-inbox.test.php
# Start the next fixture group with a fresh disposable schema. The sign-up limit
# applies to all test actors sharing the same loopback address.
docker exec -i "$db_id" mariadb -uroot < "$project/database/roomease.sql"
docker exec "$api_id" php /app/tests/reservation-terms.test.php
docker exec "$api_id" php /app/tests/review-stay.test.php
docker exec "$api_id" php /app/tests/no-show.test.php
docker exec -i "$db_id" mariadb -uroot < "$project/database/roomease.sql"
docker exec "$api_id" php /app/tests/http-status.test.php
