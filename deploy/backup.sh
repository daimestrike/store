#!/usr/bin/env bash
# Резервная копия базы магазина. Хранит 30 последних снимков.
set -euo pipefail

SRC=/opt/store-rbs/data/db.json
DEST=/var/backups/store-rbs

mkdir -p "$DEST"
if [ ! -f "$SRC" ]; then
  echo "Нет файла базы: $SRC"
  exit 0
fi

STAMP=$(date +%Y-%m-%d_%H%M)
gzip -c "$SRC" > "$DEST/db-$STAMP.json.gz"

# оставляем 30 последних копий
ls -1t "$DEST"/db-*.json.gz | tail -n +31 | xargs -r rm --

echo "Копия готова: $DEST/db-$STAMP.json.gz"
