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
RUN apt-get update && apt-get install -y --no-install-recommends libpng-dev libjpeg62-turbo-dev libwebp-dev && docker-php-ext-configure gd --with-jpeg --with-webp && docker-php-ext-install -j2 pdo_mysql gd
EOF
image=$(docker build -q "$fixture")
network=(--network none)
listen=127.0.0.1
signup_ui=0
if [[ ${1:-} == --signup-ui ]]; then
  # Only the opt-in Chromium check needs access to PHP from the host.
  network=(-p 127.0.0.1::9080)
  listen=0.0.0.0
  signup_ui=1
fi
db_id=$(docker run -d --rm "${network[@]}" --tmpfs /var/lib/mysql \
  -e MARIADB_ALLOW_EMPTY_ROOT_PASSWORD=1 mariadb:11.4 --bind-address=127.0.0.1)
for ((i=0; i<90; i++)); do
  if docker exec "$db_id" healthcheck.sh --connect --innodb_initialized >/dev/null 2>&1; then break; fi
  sleep 1
done
docker exec -i "$db_id" mariadb -uroot < "$project/database/roomease.sql"

# Only the fixture loader has schema privileges. The web app gets data access only.
docker exec -i "$db_id" mariadb -uroot <<'SQL'
CREATE USER 'qa_app'@'127.0.0.1' IDENTIFIED BY 'disposable-only';
GRANT SELECT, INSERT, UPDATE, DELETE ON roomease.* TO 'qa_app'@'127.0.0.1';
SQL

cat >"$fixture/router.php" <<'PHP'
<?php
// Simulate Apache's root and subfolder rewrites without a frontend build.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
// Simulate HTTPS termination in the loopback-only browser fixture.
if (getenv('FIXTURE_HTTPS') === '1') $_SERVER['HTTPS'] = 'on';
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
  if (is_file('/tmp/qa-mail-disabled')) return 'Private fixture SMTP diagnostic';
  return file_put_contents('/tmp/qa-mail', json_encode([$to, $subject, $text]) . "\n", FILE_APPEND | LOCK_EX) !== false;
}
PHP
api_id=$(docker run -d --rm --network "container:$db_id" --user "$(id -u):$(id -g)" \
  --tmpfs /app/backend/uploads:mode=1777 -v "$project/backend:/app/backend:ro" -v "$project/tests:/app/tests:ro" -v "$fixture/router.php:/tmp/router.php:ro" \
  --tmpfs /app/dist:mode=1777 -v "$project/index.php:/app/index.php:ro" -v "$project/page-routes.json:/app/page-routes.json:ro" \
  -v "$fixture/mail.php:/app/backend/lib/mailer.php:ro" \
  -e PHP_CLI_SERVER_WORKERS=4 -e ROOMEASE_ENV=production -e ROOMEASE_DB_HOST=127.0.0.1 \
  -e ROOMEASE_DB_NAME=roomease -e ROOMEASE_DB_USER=qa_app -e ROOMEASE_DB_PASS=disposable-only \
  -e ROOMEASE_SITE_URL=https://example.test/ -e ROOMEASE_LOG_DIR=/tmp/logs -e FIXTURE_HTTPS="$signup_ui" \
  "$image" php -S "$listen:9080" /tmp/router.php)
docker exec "$api_id" curl --noproxy '*' --retry 5 --retry-connrefused -fsS -o /dev/null http://127.0.0.1:9080/backend/api/auth/me
if ((signup_ui)); then
  cd "$project"
  ROOMEASE_WAMP_URL="http://$(docker port "$db_id" 9080/tcp)/" python3 tests/signup-ui.py "$api_id"
  exit
fi
if docker exec "$db_id" mariadb -h127.0.0.1 -uqa_app -pdisposable-only roomease -e 'CREATE TABLE qa_must_be_denied (id INT)' 2>/dev/null; then
  echo 'Unexpected schema privileges' >&2
  exit 1
fi
echo 'PASS runtime database account cannot create tables'
docker exec "$api_id" php /app/tests/hosting-security.test.php api
docker exec "$api_id" php /app/tests/hosting-security.test.php admin
docker exec "$api_id" php /app/tests/password-reset-response.test.php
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
docker exec -i "$db_id" mariadb -uroot < "$project/database/roomease.sql"
docker exec "$api_id" php /app/tests/signup-security.test.php
docker exec -i "$db_id" mariadb -uroot < "$project/database/roomease.sql"
if ! docker exec "$api_id" php /app/tests/listing-privacy.test.php; then
  docker exec "$api_id" cat /tmp/logs/php-errors.log || true
  exit 1
fi

# Run the CLI readiness gate against the disposable database, with a different
# PHP container so mail configuration is tested without ever sending mail.
docker exec -i "$db_id" mariadb -uroot < "$project/database/roomease.sql"
docker exec "$db_id" mariadb -uroot roomease -e "
  INSERT INTO users (email, username, first_name, last_name, role, password_hash)
  VALUES ('fixture@example.test','fixture','Test','Operator','super_admin','disabled-in-fixture')"
readiness_check() {
  docker run --rm --network "container:$db_id" --user "$(id -u):$(id -g)" \
    --tmpfs /app/backend/uploads:mode=1777 -v "$project/backend:/app/backend:ro" \
    --tmpfs /app/dist:mode=1777 -e ROOMEASE_ENV=production -e ROOMEASE_ENV_FILE=/tmp/env \
    -e ROOMEASE_LOG_DIR=/tmp/logs -e ROOMEASE_BACKUP_DIR=/tmp/backups \
    -e ROOMEASE_DB_HOST=127.0.0.1 -e ROOMEASE_DB_NAME=roomease -e ROOMEASE_DB_USER=qa_app \
    -e ROOMEASE_DB_PASS=disposable-only -e ROOMEASE_SITE_URL=https://example.test/ \
    -e ROOMEASE_MAIL_USERNAME=fixture@example.test -e ROOMEASE_MAIL_PASSWORD=test-only \
    "$image" sh -ec 'touch /app/dist/index.html; php /app/backend/tools/go-live-check.php'
}
readiness_check >"$fixture/readiness.log" || { cat "$fixture/readiness.log"; exit 1; }
grep -q 'No demo accounts' "$fixture/readiness.log"
echo 'PASS configuration gate accepts a dedicated operator with synthetic settings'
docker exec -i "$db_id" mariadb -uroot < "$project/database/roomease.sql"
docker exec -i "$db_id" mariadb -uroot < "$project/database/demo-data.sql"
if readiness_check >"$fixture/readiness.log"; then
  echo 'Demo data must fail the release check' >&2
  exit 1
fi
grep -q '23 demo accounts remain' "$fixture/readiness.log"
echo 'PASS configuration gate rejects the 23 seeded demo accounts'
