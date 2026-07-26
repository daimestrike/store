#!/usr/bin/env bash
# Выкладка на сервер. Запускается НА ЛОКАЛЬНОЙ машине из корня проекта:
#   bash deploy/deploy.sh              — только код (данные магазина на сервере не трогаются)
#   bash deploy/deploy.sh --with-data  — плюс каталог и фото с локальной машины (перезапишет базу!)
set -euo pipefail

SERVER="${SERVER:-root@5.44.46.90}"
APP_DIR="${APP_DIR:-/opt/store-rbs}"
WITH_DATA=false
[ "${1:-}" = "--with-data" ] && WITH_DATA=true

cd "$(dirname "$0")/.."

echo "==> Проверка сборки локально"
npm run build >/dev/null

echo "==> Копирование кода на $SERVER:$APP_DIR"
rsync -az --delete \
  --exclude node_modules --exclude .next --exclude data \
  --exclude 'public/products' --exclude pricelists --exclude .git \
  --exclude .env.local --exclude .env.production \
  ./ "$SERVER:$APP_DIR/"

if [ "$WITH_DATA" = true ]; then
  echo "==> Копирование каталога и фотографий (это долго, ~32 МБ картинок)"
  rsync -az data/db.json "$SERVER:$APP_DIR/data/db.json"
  rsync -az --delete public/products/ "$SERVER:$APP_DIR/public/products/"
fi

echo "==> Установка зависимостей и сборка на сервере"
ssh "$SERVER" bash -lc "'
  set -e
  cd $APP_DIR
  npm ci
  npm run build
  chown -R store:store $APP_DIR
  systemctl restart store-rbs
  sleep 3
  systemctl is-active store-rbs
'"

echo "==> Проверка ответа"
ssh "$SERVER" "curl -s -o /dev/null -w 'HTTP %{http_code}\n' http://127.0.0.1:3000/"

echo "Готово: http://store-rbs.ru"
