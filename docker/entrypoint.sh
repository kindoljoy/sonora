#!/bin/sh
# Container start: bind Apache to Render's $PORT, cache config, migrate.
set -e
cd /var/www/html

PORT="${PORT:-7860}"
# Rewrite in place (not sed -i): the non-root user can write these files but
# not their directory.
set_port() { c=$(sed "$1" "$2"); printf '%s\n' "$c" > "$2"; }
set_port "s/^Listen .*/Listen ${PORT}/" /etc/apache2/ports.conf
set_port "s/<VirtualHost \*:[0-9]*>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf

# Render provides the public URL; use it unless APP_URL is set explicitly.
if [ -z "${APP_URL:-}" ] && [ -n "${RENDER_EXTERNAL_URL:-}" ]; then
  export APP_URL="$RENDER_EXTERNAL_URL"
fi
# Vercel provides the production domain (e.g. sonora.vercel.app)
if [ -n "${VERCEL_PROJECT_PRODUCTION_URL:-}" ] && [ "${VERCEL_ENV:-}" = production ]; then
  export APP_URL="https://${VERCEL_PROJECT_PRODUCTION_URL}"
fi
# Hugging Face Spaces provides SPACE_HOST (e.g. user-space.hf.space)
if [ -z "${APP_URL:-}" ] && [ -n "${SPACE_HOST:-}" ]; then
  export APP_URL="https://${SPACE_HOST}"
fi
if [ -z "${APP_KEY:-}" ]; then
  if [ -z "${DB_PASSWORD:-}" ]; then
    echo "APP_KEY (atau DB_PASSWORD) belum diisi." >&2
    exit 1
  fi
  # No APP_KEY secret: derive a stable one from the DB password secret.
  APP_KEY="sonora-app-key:${DB_PASSWORD}"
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

if [ "$(id -u)" = 0 ]; then chown -R www-data:www-data storage bootstrap/cache; fi
exec "$@"
