#!/bin/sh
# Container start: bind Apache to Render's $PORT, cache config, migrate.
set -e
cd /var/www/html

PORT="${PORT:-10000}"
sed -i "s/^Listen .*/Listen ${PORT}/" /etc/apache2/ports.conf
sed -i "s/<VirtualHost \*:[0-9]*>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf

# Render provides the public URL; use it unless APP_URL is set explicitly.
if [ -z "${APP_URL:-}" ] && [ -n "${RENDER_EXTERNAL_URL:-}" ]; then
  export APP_URL="$RENDER_EXTERNAL_URL"
fi
if [ -z "${APP_KEY:-}" ]; then
  echo "APP_KEY belum diisi. Buat dengan: php artisan key:generate --show" >&2
  exit 1
fi
# Render's generateValue is a random string, not Laravel's "base64:<32 bytes>"
# format: derive a stable 32-byte key from it.
case "$APP_KEY" in
  base64:*) ;;
  *) APP_KEY=$(php -r 'echo "base64:".base64_encode(hash("sha256", getenv("APP_KEY"), true));')
     export APP_KEY ;;
esac

php artisan package:discover --ansi
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan migrate --force

# Promote the owner's account (registered normally on the site) to admin.
if [ -n "${SONORA_ADMIN_EMAIL:-}" ]; then
  php artisan sonora:create-admin --email="$SONORA_ADMIN_EMAIL" --promote-only
fi

chown -R www-data:www-data storage bootstrap/cache
exec "$@"
