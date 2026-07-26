# Развёртывание РБС СТОР на сервер

Сервер: `5.44.46.90` · домены: `store-rbs.ru` (основной), `www.store-rbs.ru` и `стор-рбс.рф`
(в punycode — `xn----btb1bibcfc.xn--p1ai`) как зеркала с редиректом на основной.

## 0. Доступ по ключу

Пароль root вводить не нужно ни в одной команде, кроме этой — она один раз кладёт ваш публичный ключ на сервер:

```bash
ssh-copy-id -o StrictHostKeyChecking=accept-new root@5.44.46.90
```

После этого `ssh root@5.44.46.90` заходит без пароля, а сам пароль стоит сменить командой `passwd` на сервере —
он засветился в переписке.

## 1. Первый выкат

```bash
bash deploy/deploy.sh --with-data
```

Скрипт соберёт проект локально, зальёт код, каталог (`data/db.json`) и фотографии товаров,
поставит зависимости, соберёт проект на сервере и перезапустит службу.

## 2. Подготовка сервера (один раз, на сервере)

```bash
ssh root@5.44.46.90
cp /opt/store-rbs/.env.example /opt/store-rbs/.env.production
nano /opt/store-rbs/.env.production   # SITE_URL, SHOP_NAME, MANAGER_EMAIL, ADMIN_PASSWORD
bash /opt/store-rbs/deploy/setup-server.sh
systemctl start store-rbs
```

`setup-server.sh` ставит Node 20, nginx, файрвол, systemd-службу, ежедневный бэкап базы в `/var/backups/store-rbs`.

## 3. HTTPS

Сначала направьте A-записи всех трёх доменов на `5.44.46.90`, затем:

```bash
bash /opt/store-rbs/deploy/certbot.sh admin@store-rbs.ru
```

Скрипт выпустит сертификаты, включит редирект на https и переключит `SITE_URL` на `https://store-rbs.ru`.

## Дальнейшие обновления

```bash
bash deploy/deploy.sh
```

Без `--with-data` данные магазина на сервере (заявки, клиенты, каталог) не трогаются.

## Полезное на сервере

```bash
systemctl status store-rbs      # состояние
journalctl -u store-rbs -f      # логи службы
tail -f /var/log/store-rbs.log  # вывод приложения
/usr/local/bin/store-rbs-backup # ручной бэкап базы
```

Прайсы поставщика для импорта каталога кладутся в `/opt/store-rbs/pricelists` — этот путь уже прописан
в `.env.production` как `PRICELIST_DIR`, он подставляется в форме «Админка → Импорт каталога (Excel)».

## Ограничение текущей версии

Данные магазина лежат в `data/db.json` и обслуживаются одним процессом Node. Это нормально работает для одного
сервера и текущих объёмов, но горизонтально не масштабируется. При росте нагрузки переносим хранилище на
PostgreSQL — затрагиваются только `src/lib/db.ts` и `src/lib/repo.ts`.
