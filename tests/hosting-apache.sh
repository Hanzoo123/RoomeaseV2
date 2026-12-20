#!/usr/bin/env bash
# Exercise stock rewrite rules on an offline Apache instance with synthetic files only.
set -euo pipefail
cd "$(dirname "$0")/.."
image=$(docker build -q - <<'EOF'
FROM php:8.3-cli
RUN apt-get update && apt-get install -y --no-install-recommends apache2 && a2enmod headers rewrite
EOF
)
docker run -i --rm --network none -v "$PWD/.htaccess:/stock:ro" "$image" bash -se <<'EOF'
cd /var/www/html
umask 022
trap 'tail -5 /var/log/apache2/error.log' ERR
echo '<Directory /var/www/html>
  AllowOverride All
</Directory>
ServerName localhost' >>/etc/apache2/apache2.conf
install -m 644 /stock .htaccess
mkdir -p backend/uploads/avatars backend/uploads/listings backend/config backend/backups backend/logs
for file in .env backend/config/test.php backend/logs/test.log backend/backups/test.sql backend/uploads/listings/test.jpg; do
  echo "denied fixture" >"$file"
done
echo "allowed fixture" >backend/uploads/avatars/test.jpg
apache2ctl start
base=http://127.0.0.1
test "$(curl --noproxy '*' --retry 5 --retry-connrefused -fsS "$base/backend/uploads/avatars/test.jpg")" = 'allowed fixture'
for file in .env backend/config/test.php backend/logs/test.log backend/backups/test.sql backend/uploads/listings/test.jpg; do
  status=$(curl --noproxy '*' -sS -o /tmp/response -w '%{http_code}' "$base/$file")
  if [[ $status != 403 && $status != 404 ]] || grep -q 'denied fixture' /tmp/response; then
    echo "Unexpected response for $file ($status)" >&2
    exit 1
  fi
done
echo 'PASS stock Apache rules deny private fixtures and raw listing photos while serving avatars'
EOF
