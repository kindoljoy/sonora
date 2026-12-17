# SONORA — single image: Laravel API + built React SPA (Apache + PHP 8.4).
# Runs as root (Render) or as uid 1000 (Hugging Face Spaces), on $PORT
# (default 7860). Only secrets need to be supplied at runtime.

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
RUN sed -ri 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
 && sed -ri 's/^Listen 80$/Listen 7860/' /etc/apache2/ports.conf \
 && sed -ri 's/<VirtualHost \*:80>/<VirtualHost *:7860>/' /etc/apache2/sites-available/000-default.conf
COPY docker/apache.conf /etc/apache2/conf-available/sonora.conf
COPY docker/mpm.conf /etc/apache2/mods-available/mpm_prefork.conf
COPY docker/php.ini "$PHP_INI_DIR/conf.d/zz-sonora.ini"
RUN a2enconf sonora && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"

# Production defaults; secrets (DB_PASSWORD, YOUTUBE_API_KEY, ...) come from
# the platform's secret store at runtime.
ENV APP_NAME=SONORA \
    APP_ENV=production \
    APP_DEBUG=false \
    APP_LOCALE=id \
    LOG_CHANNEL=stderr \
    LOG_LEVEL=warning \
    DB_CONNECTION=mysql \
    DB_PORT=4000 \
    DB_DATABASE=sonora \
    MYSQL_ATTR_SSL_CA=/etc/ssl/certs/ca-certificates.crt \
    SESSION_DRIVER=database \
    SESSION_ENCRYPT=true \
    SESSION_SECURE_COOKIE=true \
    CACHE_STORE=database \
    QUEUE_CONNECTION=sync \
    MAIL_MAILER=log \
    YOUTUBE_DRIVER=youtube \
    YOUTUBE_REGION_CODE=ID \
    PORT=7860

WORKDIR /var/www/html
COPY --from=vendor /app ./
COPY --from=frontend /src/backend/public/app ./public/app
# Writable by both www-data (root start) and uid 1000 (Hugging Face)
RUN rm -f .env \
 && chown -R 1000:www-data storage bootstrap/cache \
 && chmod -R ug+rwX storage bootstrap/cache \
 && mkdir -p /var/run/apache2 /var/lock/apache2 /var/log/apache2 \
 && chown -R 1000:www-data /var/run/apache2 /var/lock/apache2 /var/log/apache2 \
      /etc/apache2/ports.conf /etc/apache2/sites-available/000-default.conf

COPY docker/entrypoint.sh /usr/local/bin/sonora-entrypoint
RUN chmod +x /usr/local/bin/sonora-entrypoint

EXPOSE 7860
USER 1000
ENTRYPOINT ["sonora-entrypoint"]
CMD ["apache2-foreground"]
