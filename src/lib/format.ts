export function money(value: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function rub(value: number): string {
  return `${money(value)} ₽`;
}

export function plural(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(n) % 100;
  const n1 = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (n1 > 1 && n1 < 5) return forms[1];
  if (n1 === 1) return forms[0];
  return forms[2];
}

export function packWord(n: number, unit: string): string {
  if (unit === "коробка") return plural(n, ["коробка", "коробки", "коробок"]);
  if (unit === "мешок") return plural(n, ["мешок", "мешка", "мешков"]);
  return plural(n, ["упаковка", "упаковки", "упаковок"]);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long", year: "numeric" }).format(
    new Date(iso),
  );
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export const STOCK_LABEL: Record<string, string> = {
  in: "В наличии",
  low: "Мало на складе",
  out: "Под заказ",
};

export const BADGE_LABEL: Record<string, string> = {
  new: "Новинка",
  promo: "Акция",
  best: "Лучшая цена",
  special: "Спецпредложение",
};

export const ORDER_STATUS_LABEL: Record<string, string> = {
  new: "Новая",
  processing: "В работе",
  confirmed: "Подтверждена",
  done: "Выполнена",
  canceled: "Отменена",
};

export const ORDER_STATUS_STYLE: Record<string, string> = {
  new: "bg-brand-100 text-brand-700",
  processing: "bg-amber-100 text-amber-700",
  confirmed: "bg-indigo-100 text-indigo-700",
  done: "bg-emerald-100 text-emerald-700",
  canceled: "bg-rose-100 text-rose-700",
};
