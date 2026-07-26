import { getDb } from "./db";
import { getCategoryById } from "./repo";
import type { Customer, PriceRule, Product } from "./types";

export type PriceKind = "base" | "tier" | "group" | "personal" | "promo";

export interface PriceResult {
  /** Итоговая цена за штуку, руб. */
  unitPrice: number;
  /** Базовая цена за штуку без скидок. */
  basePrice: number;
  kind: PriceKind;
  note: string;
  /** Скидка к базовой цене, %. */
  discountPercent: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function ruleMatchesProduct(rule: PriceRule, product: Product): boolean {
  if (rule.productId) return rule.productId === product.id;
  if (rule.categoryId) {
    if (rule.categoryId === product.categoryId) return true;
    const parent = getCategoryById(product.categoryId)?.parentId;
    return parent === rule.categoryId;
  }
  return false;
}

function ruleActive(rule: PriceRule, at: Date): boolean {
  if (!rule.active) return false;
  if (rule.dateFrom && at < new Date(rule.dateFrom)) return false;
  if (rule.dateTo && at > new Date(rule.dateTo)) return false;
  return true;
}

function applyRule(rule: PriceRule, base: number): number | null {
  if (rule.price !== null && rule.price !== undefined) return rule.price;
  if (rule.discountPercent) return round2(base * (1 - rule.discountPercent / 100));
  return null;
}

/**
 * Итоговая цена за штуку с учётом: базовой цены, ступеней по объёму,
 * ценовой группы клиента, индивидуальной цены и акций по датам.
 * Выигрывает наименьшая цена.
 */
export function resolvePrice(
  product: Product,
  packs: number,
  customer?: Customer | null,
  at: Date = new Date(),
): PriceResult {
  const db = getDb();
  const base = product.price;
  const candidates: Array<{ price: number; kind: PriceKind; note: string }> = [
    { price: base, kind: "base", note: "Базовая оптовая цена" },
  ];

  // Ступенчатая цена по объёму.
  const tier = [...product.tiers]
    .filter((t) => packs >= t.minPacks)
    .sort((a, b) => b.minPacks - a.minPacks)[0];
  if (tier) {
    candidates.push({
      price: tier.price,
      kind: "tier",
      note: `Цена от ${tier.minPacks} ${product.packUnit === "коробка" ? "коробок" : "упаковок"}`,
    });
  }

  // Скидка ценовой группы клиента.
  const group = customer?.groupId ? db.priceGroups.find((g) => g.id === customer.groupId) : undefined;
  if (group && group.discountPercent > 0) {
    candidates.push({
      price: round2(base * (1 - group.discountPercent / 100)),
      kind: "group",
      note: `Цена группы «${group.title}»`,
    });
  }

  for (const rule of db.priceRules) {
    if (!ruleActive(rule, at)) continue;
    if (!ruleMatchesProduct(rule, product)) continue;

    if (rule.kind === "personal") {
      if (!customer || rule.customerId !== customer.id) continue;
      const price = applyRule(rule, base);
      if (price !== null) candidates.push({ price, kind: "personal", note: "Индивидуальная цена" });
    } else if (rule.kind === "group") {
      if (!customer || !customer.groupId || rule.groupId !== customer.groupId) continue;
      const price = applyRule(rule, base);
      if (price !== null) candidates.push({ price, kind: "group", note: rule.comment || "Цена ценовой группы" });
    } else if (rule.kind === "promo") {
      const price = applyRule(rule, base);
      if (price !== null) candidates.push({ price, kind: "promo", note: rule.comment || "Акционная цена" });
    }
  }

  const best = candidates.reduce((a, b) => (b.price < a.price ? b : a));
  const unitPrice = round2(best.price);
  return {
    unitPrice,
    basePrice: base,
    kind: best.kind,
    note: best.note,
    discountPercent: base > 0 ? Math.round(((base - unitPrice) / base) * 100) : 0,
  };
}

/** Цена за упаковку/коробку. */
export function packPrice(product: Product, unitPrice: number): number {
  return round2(unitPrice * product.packQty);
}

export function lineTotal(product: Product, unitPrice: number, packs: number): number {
  return round2(unitPrice * product.packQty * packs);
}

/** Ступени цены для карточки товара, с учётом клиента. */
export function priceLadder(product: Product, customer?: Customer | null) {
  const steps = [1, ...product.tiers.map((t) => t.minPacks)];
  return steps.map((packs) => {
    const r = resolvePrice(product, packs, customer);
    return { packs, unitPrice: r.unitPrice, note: r.note, kind: r.kind };
  });
}

/** Активные акции на товар (для бейджа и вывода периода). */
export function activePromos(product: Product, at: Date = new Date()): PriceRule[] {
  return getDb().priceRules.filter(
    (r) => r.kind === "promo" && ruleActive(r, at) && ruleMatchesProduct(r, product),
  );
}
