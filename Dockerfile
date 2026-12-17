# SONORA — single image: Laravel API + built React SPA (Apache + PHP 8.4).
# Built by Render from the repo root; see render.yaml.

# ---- 1. Frontend build (outputs to backend/public/app) -------------------
FROM node:22-alpine AS frontend
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---- 2. PHP dependencies ---------------------------------------------------
FROM composer:2 AS vendor
WORKDIR /app
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --prefer-dist --no-interaction --no-scripts --no-autoloader --ignore-platform-reqs
COPY backend/ ./
RUN composer dump-autoload --optimize --no-dev --no-scripts

# ---- 3. Runtime ------------------------------------------------------------
FROM php:8.4-apache

RUN apt-get update \
 && apt-get install -y --no-install-recommends libicu-dev ca-certificates \
 && docker-php-ext-install pdo_mysql intl opcache \
 && a2enmod rewrite headers \
 && rm -rf /var/lib/apt/lists/*

ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf
COPY docker/apache.conf /etc/apache2/conf-available/sonora.conf
COPY docker/mpm.conf /etc/apache2/mods-available/mpm_prefork.conf
COPY docker/php.ini "$PHP_INI_DIR/conf.d/zz-sonora.ini"
RUN a2enconf sonora && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"

WORKDIR /var/www/html
COPY --from=vendor /app ./
COPY --from=frontend /src/backend/public/app ./public/app
RUN rm -f .env && chown -R www-data:www-data storage bootstrap/cache

COPY docker/entrypoint.sh /usr/local/bin/sonora-entrypoint
RUN chmod +x /usr/local/bin/sonora-entrypoint

EXPOSE 10000
ENTRYPOINT ["sonora-entrypoint"]
CMD ["apache2-foreground"]
