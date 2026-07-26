#!/usr/bin/env bash
# HTTPS для основного домена и зеркал. Запускать на сервере ПОСЛЕ настройки DNS.
set -euo pipefail

EMAIL="${1:-}"
if [ -z "$EMAIL" ]; then
  echo "Использование: bash certbot.sh admin@store-rbs.ru"
  exit 1
fi

apt-get install -y certbot python3-certbot-nginx

certbot --nginx --non-interactive --agree-tos --redirect \
  -m "$EMAIL" \
  -d store-rbs.ru -d www.store-rbs.ru \
  -d xn----btb1bibcfc.xn--p1ai -d www.xn----btb1bibcfc.xn--p1ai

# После выпуска сертификатов сайт работает по https — фиксируем это для canonical и sitemap.
sed -i 's|^SITE_URL=.*|SITE_URL=https://store-rbs.ru|' /opt/store-rbs/.env.production
systemctl restart store-rbs

echo "Готово. Автопродление проверяется командой: certbot renew --dry-run"
