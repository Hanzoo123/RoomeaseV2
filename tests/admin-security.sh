#!/usr/bin/env bash
# Isolated HTTP regression tests. Only the test PHP workers can reach MariaDB.
set -euo pipefail
project=$(cd "$(dirname "$0")/.." && pwd)
db=
web=
cleanup() {
  if [[ -n $web ]]; then docker stop -t 1 "$web" >/dev/null; fi
  if [[ -n $db ]]; then docker stop -t 1 "$db" >/dev/null; fi
}
trap cleanup EXIT

image=${ADMIN_TEST_PHP_IMAGE:-}
if [[ -z $image ]]; then
  image=$(docker build -q - <<'EOF'
FROM php:8.3-cli
RUN docker-php-ext-install pdo_mysql
EOF
)
fi
db_password=$(openssl rand -hex 20)
db=$(docker run -d --rm --network none --tmpfs /var/lib/mysql \
  -e MARIADB_ALLOW_EMPTY_ROOT_PASSWORD=1 mariadb:11.4 --bind-address=127.0.0.1)
for ((i=0; i<90; i++)); do
  if docker exec "$db" healthcheck.sh --connect --innodb_initialized >/dev/null 2>&1; then break; fi
  sleep 1
done
docker exec -i "$db" mariadb -uroot < "$project/database/roomease.sql"
docker exec -i "$db" mariadb -uroot <<SQL
CREATE USER 'admin_fixture'@'%' IDENTIFIED BY '$db_password';
GRANT SELECT, INSERT, UPDATE, DELETE ON roomease.* TO 'admin_fixture'@'%';
SQL
web=$(docker run -d --rm --network "container:$db" --user "$(id -u):$(id -g)" \
  --tmpfs /app/backend/uploads:mode=1777 -v "$project/backend:/app/backend:ro" -v "$project/tests:/app/tests:ro" \
  -e ROOMEASE_ENV=production -e ROOMEASE_LOG_DIR=/tmp/logs -e ROOMEASE_ADMIN_IDLE_MINUTES=5 \
  -e ROOMEASE_DB_HOST=127.0.0.1 -e ROOMEASE_DB_NAME=roomease -e ROOMEASE_DB_USER=admin_fixture \
  -e ROOMEASE_DB_PASS="$db_password" -e PHP_CLI_SERVER_WORKERS=4 \
  "$image" php -S 127.0.0.1:9080 -t /app/backend/admin)
docker exec "$web" sh -ec 'find /app/backend/admin -name "*.php" -print0 | xargs -0 -n 1 php -l >/dev/null'
if ! docker exec "$web" php /app/tests/admin-security.test.php; then
  docker exec "$web" cat /tmp/logs/php-errors.log || true
  exit 1
fi
docker exec "$web" sh -ec 'if [ -s /tmp/logs/php-errors.log ]; then cat /tmp/logs/php-errors.log; exit 1; fi'
