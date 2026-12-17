#!/usr/bin/env bash
# Run on the server from the repo root (e.g. /var/www/sonora) to deploy the
# current branch. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")/.."

git pull --ff-only

echo "→ Backend"
cd backend
composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction
php artisan down --retry=15 || true
php artisan migrate --force
php artisan config:cache
php artisan route:cache
php artisan view:cache

echo "→ Frontend"
cd ../frontend
npm ci --no-audit --no-fund
npm run build            # outputs to backend/public/app

cd ../backend
php artisan up
sudo systemctl reload php8.4-fpm
echo "✓ Deployed $(git rev-parse --short HEAD)"
