#!/usr/bin/env bash
# Первичная подготовка сервера под РБС СТОР. Запускается на сервере от root ОДИН раз.
set -euo pipefail

APP_USER=store
APP_DIR=/opt/store-rbs
DOMAIN=store-rbs.ru
DOMAIN_IDN=xn----btb1bibcfc.xn--p1ai   # стор-рбс.рф

echo "==> Пакеты"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y ca-certificates curl gnupg rsync nginx ufw

echo "==> Node.js 20 LTS"
if ! command -v node >/dev/null || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi
node -v

echo "==> Пользователь и каталоги"
id -u "$APP_USER" >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin "$APP_USER"
mkdir -p "$APP_DIR" "$APP_DIR/data" "$APP_DIR/public/products" "$APP_DIR/pricelists" /var/backups/store-rbs
chown -R "$APP_USER:$APP_USER" "$APP_DIR" /var/backups/store-rbs

echo "==> systemd"
install -m 644 "$APP_DIR/deploy/store-rbs.service" /etc/systemd/system/store-rbs.service
systemctl daemon-reload
systemctl enable store-rbs

echo "==> nginx"
install -m 644 "$APP_DIR/deploy/nginx.conf" /etc/nginx/sites-available/store-rbs
ln -sf /etc/nginx/sites-available/store-rbs /etc/nginx/sites-enabled/store-rbs
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo "==> Файрвол"
# Правила добавляем, но ufw НЕ включаем: на сервере могут работать другие службы
# (например, VPN на нестандартных портах), и включение файрвола вслепую их отрежет.
if ufw status 2>/dev/null | head -1 | grep -q "active"; then
  ufw allow OpenSSH >/dev/null 2>&1 || true
  ufw allow 'Nginx Full' >/dev/null 2>&1 || true
  echo "правила для nginx добавлены в активный ufw"
else
  echo "ufw выключен — оставляем как есть"
fi

echo "==> Ежедневный бэкап базы"
install -m 755 "$APP_DIR/deploy/backup.sh" /usr/local/bin/store-rbs-backup
cat >/etc/cron.d/store-rbs-backup <<'CRON'
20 4 * * * root /usr/local/bin/store-rbs-backup >/var/log/store-rbs-backup.log 2>&1
CRON

echo
echo "Готово. Дальше:"
echo "  1) Проверьте, что A-записи $DOMAIN, www.$DOMAIN и $DOMAIN_IDN указывают на этот сервер."
echo "  2) Выпустите сертификаты:  bash $APP_DIR/deploy/certbot.sh"
echo "  3) Запуск:                 systemctl start store-rbs"
