#!/usr/bin/env bash
# Local browser tests of the built site. Both the database and uploaded files live in RAM.
set -euo pipefail
cd "$(dirname "$0")/.."
test -s dist/index.html || { echo "Run npm run build first." >&2; exit 1; }
fixture=$(mktemp -d)
db=''
web=''
cleanup() {
  if [[ -n "$web" ]]; then docker stop "$web" >/dev/null; fi
  if [[ -n "$db" ]]; then docker stop "$db" >/dev/null; fi
  rm -f "$fixture/Dockerfile" "$fixture/router.php" "$fixture/mail.php"
  rmdir "$fixture"
}
trap cleanup EXIT

cat >"$fixture/Dockerfile" <<'DOCKER'
FROM php:8.3-cli
RUN docker-php-ext-install pdo_mysql
DOCKER
image=$(docker build -q "$fixture")
db=$(docker run --rm -d --tmpfs /var/lib/mysql -p 127.0.0.1::8080 -e MARIADB_ALLOW_EMPTY_ROOT_PASSWORD=1 mariadb:11.4 --bind-address=127.0.0.1)
for ((i=0; i<90; i++)); do
  if docker exec "$db" healthcheck.sh --connect --innodb_initialized >/dev/null 2>&1; then break; fi
  sleep 1
done
docker exec -i "$db" mariadb -uroot < database/roomease.sql
docker exec -i "$db" mariadb -uroot < database/demo-data.sql

cat >"$fixture/router.php" <<'PHP'
<?php
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (str_starts_with($path, '/backend/api/')) {
    $_SERVER['SCRIPT_NAME'] = '/backend/api/index.php';
    require '/app/backend/api/index.php';
    return;
}
if (preg_match('~^/(assets/|images/|fonts/|favicon\.svg$|backend/(admin|uploads)/)~', $path)) return false;
$_SERVER['SCRIPT_NAME'] = '/index.php';
require '/app/index.php';
PHP
cat >"$fixture/mail.php" <<'PHP'
<?php
function mail_enabled() { return false; }
function send_mail($to, $subject, $text, $html = null) { return false; }
PHP
web=$(docker run --rm -d --network "container:$db" --user "$(id -u):$(id -g)" \
  --tmpfs /app/backend/uploads:mode=1777 -v "$PWD/backend:/app/backend:ro" \
  -v "$PWD/index.php:/app/index.php:ro" -v "$PWD/page-routes.json:/app/page-routes.json:ro" \
  -v "$PWD/dist:/app/dist:ro" -v "$PWD/dist/assets:/app/assets:ro" \
  -v "$PWD/dist/images:/app/images:ro" -v "$PWD/dist/favicon.svg:/app/favicon.svg:ro" \
  -v "$fixture/mail.php:/app/backend/lib/mailer.php:ro" -v "$fixture/router.php:/tmp/router.php:ro" \
  -e ROOMEASE_ENV=local -e ROOMEASE_DB_HOST=127.0.0.1 -e ROOMEASE_DB_NAME=roomease -e ROOMEASE_DB_USER=root \
  -e PHP_CLI_SERVER_WORKERS=4 "$image" php -S 0.0.0.0:8080 -t /app /tmp/router.php)
url="http://$(docker port "$db" 8080/tcp)"
curl --retry 5 --retry-connrefused -fsS "$url/backend/api/auth/me" -o /dev/null
python3 tests/workspace-release.py "$url"
# Use an export marker only in the disposable fixture.
docker exec "$db" mariadb -uroot roomease -e "UPDATE boarding_houses SET name='+QA Export' ORDER BY boarding_house_id LIMIT 1"
python3 tests/admin-export.py "$url"
