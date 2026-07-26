#!/usr/bin/env bash
# Проверка, что домены доехали до сервера. Запускать на сервере: bash deploy/check-dns.sh
set -u

IP="${IP:-5.44.46.90}"
DOMAINS=(store-rbs.ru www.store-rbs.ru xn----btb1bibcfc.xn--p1ai www.xn----btb1bibcfc.xn--p1ai)

command -v dig >/dev/null || { echo "Нужен dnsutils: apt-get install -y dnsutils"; exit 1; }

echo "Ожидаемый адрес: $IP"
echo
ready=0
for d in "${DOMAINS[@]}"; do
  a=$(dig +short @8.8.8.8 A "$d" | tail -1)
  if [ "$a" = "$IP" ]; then
    printf "  ✓ %-36s %s\n" "$d" "$a"
    ready=$((ready + 1))
  elif [ -z "$a" ]; then
    printf "  · %-36s записи нет\n" "$d"
  else
    printf "  ✗ %-36s %s (ожидался %s)\n" "$d" "$a" "$IP"
  fi
done

echo
if [ "$ready" -ge 1 ]; then
  echo "Часть доменов уже указывает на сервер — можно проверять сайт по имени:"
  for d in "${DOMAINS[@]}"; do
    code=$(curl -s -o /dev/null -m 10 -w "%{http_code}" "http://$d/" 2>/dev/null)
    [ -n "$code" ] && printf "  http://%-34s HTTP %s\n" "$d" "$code"
  done
else
  echo "Записи ещё не разошлись. Обновление DNS занимает от 15 минут до нескольких часов."
fi
