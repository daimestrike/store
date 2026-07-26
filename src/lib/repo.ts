import { getDb } from "./db";
import type { Category, ContentPage, Customer, Order, Product } from "./types";

export interface CategoryNode extends Category {
  children: Category[];
}

export function getSections(): Category[] {
  return getDb()
    .categories.filter((c) => c.parentId === null)
    .sort((a, b) => a.sort - b.sort);
}

export function getChildren(parentId: string): Category[] {
  return getDb()
    .categories.filter((c) => c.parentId === parentId)
    .sort((a, b) => a.sort - b.sort);
}

export function getCatalogTree(): CategoryNode[] {
  return getSections().map((s) => ({ ...s, children: getChildren(s.id) }));
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return getDb().categories.find((c) => c.slug === slug);
}

export function getCategoryById(id: string): Category | undefined {
  return getDb().categories.find((c) => c.id === id);
}

/** Все id категории и её потомков — для выборки товаров раздела. */
export function categoryIdsWithin(id: string): string[] {
  const kids = getChildren(id).map((c) => c.id);
  return [id, ...kids];
}

export function categoryPath(categoryId: string): Category[] {
  const cat = getCategoryById(categoryId);
  if (!cat) return [];
  if (!cat.parentId) return [cat];
  const parent = getCategoryById(cat.parentId);
  return parent ? [parent, cat] : [cat];
}

export function countProducts(): number {
  return getDb().products.filter((p) => p.active).length;
}

export function getProductBySlug(slug: string): Product | undefined {
  return getDb().products.find((p) => p.slug === slug);
}

export function getProductById(id: string): Product | undefined {
  return getDb().products.find((p) => p.id === id);
}

export function getProductsByIds(ids: string[]): Product[] {
  const set = new Set(ids);
  return getDb().products.filter((p) => set.has(p.id));
}

export type SortKey = "popular" | "price-asc" | "price-desc" | "new" | "title";

export interface ProductQuery {
  categoryIds?: string[];
  search?: string;
  badges?: string[];
  materials?: string[];
  colors?: string[];
  brands?: string[];
  inStock?: boolean;
  priceMin?: number;
  priceMax?: number;
  businessType?: string;
  sort?: SortKey;
  page?: number;
  perPage?: number;
  includeInactive?: boolean;
}

export interface Facets {
  materials: Array<{ value: string; count: number }>;
  colors: Array<{ value: string; count: number }>;
  brands: Array<{ value: string; count: number }>;
  priceMin: number;
  priceMax: number;
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/ё/g, "е").trim();
}

export function matchesSearch(p: Product, q: string): boolean {
  const n = normalize(q);
  if (!n) return true;
  const words = n.split(/\s+/).filter(Boolean);
  const haystack = normalize(`${p.title} ${p.sku} ${p.size} ${p.brand} ${p.material}`);
  return words.every((w) => haystack.includes(w));
}

function applyFilters(products: Product[], query: ProductQuery): Product[] {
  const catSet = query.categoryIds ? new Set(query.categoryIds) : null;
  return products.filter((p) => {
    if (!query.includeInactive && !p.active) return false;
    if (catSet && !catSet.has(p.categoryId)) return false;
    if (query.search && !matchesSearch(p, query.search)) return false;
    if (query.badges?.length && !query.badges.some((b) => p.badges.includes(b as never))) return false;
    if (query.materials?.length && !query.materials.includes(p.material)) return false;
    if (query.colors?.length && !query.colors.includes(p.color)) return false;
    if (query.brands?.length && !query.brands.includes(p.brand)) return false;
    if (query.inStock && p.stock === "out") return false;
    if (query.priceMin !== undefined && p.price < query.priceMin) return false;
    if (query.priceMax !== undefined && p.price > query.priceMax) return false;
    if (query.businessType && !p.businessTypes.includes(query.businessType)) return false;
    return true;
  });
}

function sortProducts(products: Product[], sort: SortKey = "popular"): Product[] {
  const sorted = [...products];
  switch (sort) {
    case "price-asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price-desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "new":
      return sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case "title":
      return sorted.sort((a, b) => a.title.localeCompare(b.title, "ru"));
    default:
      return sorted.sort((a, b) => b.popularity - a.popularity);
  }
}

export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  perPage: number;
  pages: number;
  facets: Facets;
}

export function queryProducts(query: ProductQuery): ProductPage {
  const all = getDb().products;
  const filtered = applyFilters(all, query);

  // Фасеты считаем по выборке без учёта самих фасетных фильтров, но с учётом категории и поиска.
  const facetBase = applyFilters(all, {
    categoryIds: query.categoryIds,
    search: query.search,
    businessType: query.businessType,
    badges: query.badges,
    includeInactive: query.includeInactive,
  });

  const countBy = (key: keyof Product) => {
    const map = new Map<string, number>();
    for (const p of facetBase) {
      const v = String(p[key] ?? "").trim();
      if (!v) continue; // у импортированных позиций характеристика может быть не заполнена
      map.set(v, (map.get(v) ?? 0) + 1);
    }
    return [...map.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, "ru"));
  };

  const prices = facetBase.map((p) => p.price);
  const facets: Facets = {
    materials: countBy("material"),
    colors: countBy("color"),
    brands: countBy("brand"),
    priceMin: prices.length ? Math.floor(Math.min(...prices)) : 0,
    priceMax: prices.length ? Math.ceil(Math.max(...prices)) : 0,
  };

  const perPage = query.perPage ?? 24;
  const page = Math.max(1, query.page ?? 1);
  const sorted = sortProducts(filtered, query.sort);
  const total = sorted.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const items = sorted.slice((page - 1) * perPage, (page - 1) * perPage + perPage);

  return { items, total, page: Math.min(page, pages), perPage, pages, facets };
}

export function suggest(term: string, limit = 8): Product[] {
  const q = normalize(term);
  if (q.length < 2) return [];
  const scored: Array<{ p: Product; score: number }> = [];
  for (const p of getDb().products) {
    if (!p.active) continue;
    const title = normalize(p.title);
    const sku = normalize(p.sku);
    let score = -1;
    if (sku.startsWith(q) || sku === q) score = 100;
    else if (title.startsWith(q)) score = 80;
    else if (matchesSearch(p, term)) score = 40 + Math.min(20, p.popularity / 5);
    if (score >= 0) scored.push({ p, score });
    if (scored.length > 400) break;
  }
  return scored
    .sort((a, b) => b.score - a.score || b.p.popularity - a.p.popularity)
    .slice(0, limit)
    .map((s) => s.p);
}

export function relatedProducts(product: Product, limit = 6): Product[] {
  const sameCat = getDb().products.filter(
    (p) => p.categoryId === product.categoryId && p.id !== product.id && p.active,
  );
  const sorted = sameCat.sort((a, b) => Math.abs(a.price - product.price) - Math.abs(b.price - product.price));
  if (sorted.length >= limit) return sorted.slice(0, limit);
  const parent = getCategoryById(product.categoryId)?.parentId;
  const siblings = parent
    ? getDb().products.filter(
        (p) => p.active && p.id !== product.id && getCategoryById(p.categoryId)?.parentId === parent,
      )
    : [];
  const seen = new Set(sorted.map((p) => p.id));
  for (const p of siblings) {
    if (sorted.length >= limit) break;
    if (!seen.has(p.id)) {
      sorted.push(p);
      seen.add(p.id);
    }
  }
  return sorted.slice(0, limit);
}

export type CollectionKey = "popular" | "new" | "promo" | "special";

export const COLLECTIONS: Record<CollectionKey, { title: string; description: string }> = {
  popular: { title: "Популярные товары", description: "Позиции, которые чаще всего заказывают оптовые клиенты." },
  new: { title: "Новинки", description: "Недавно появившиеся позиции ассортимента." },
  promo: { title: "Акции", description: "Товары с действующей акционной ценой." },
  special: { title: "Спецпредложения", description: "Ограниченные партии и особые условия по объёму." },
};

export function collectionProducts(key: CollectionKey, limit = 24): Product[] {
  const db = getDb();
  const all = db.products.filter((p) => p.active);
  switch (key) {
    case "new":
      return [...all]
        .filter((p) => p.badges.includes("new"))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit);
    case "promo": {
      // Бейдж «Акция» плюс всё, на что действует активное акционное правило.
      const now = new Date();
      const activeRules = db.priceRules.filter(
        (r) =>
          r.kind === "promo" &&
          r.active &&
          (!r.dateFrom || new Date(r.dateFrom) <= now) &&
          (!r.dateTo || new Date(r.dateTo) >= now),
      );
      const productIds = new Set(activeRules.map((r) => r.productId).filter(Boolean) as string[]);
      const categoryIds = new Set(activeRules.map((r) => r.categoryId).filter(Boolean) as string[]);
      return all
        .filter(
          (p) =>
            p.badges.includes("promo") ||
            productIds.has(p.id) ||
            categoryIds.has(p.categoryId) ||
            categoryIds.has(getCategoryById(p.categoryId)?.parentId ?? ""),
        )
        .slice(0, limit);
    }
    case "special":
      return all.filter((p) => p.badges.includes("special") || p.badges.includes("best")).slice(0, limit);
    default:
      return [...all].sort((a, b) => b.popularity - a.popularity).slice(0, limit);
  }
}

export function getCustomerById(id: string | null | undefined): Customer | undefined {
  if (!id) return undefined;
  return getDb().customers.find((c) => c.id === id);
}

export function getCustomerByEmail(email: string): Customer | undefined {
  const e = email.toLowerCase().trim();
  return getDb().customers.find((c) => c.email.toLowerCase() === e);
}

export function getStaffByEmail(email: string) {
  const e = email.toLowerCase().trim();
  return getDb().staff.find((s) => s.email.toLowerCase() === e);
}

export function getStaffById(id: string | null | undefined) {
  if (!id) return undefined;
  return getDb().staff.find((s) => s.id === id);
}

export function ordersOfCustomer(customerId: string): Order[] {
  return getDb()
    .orders.filter((o) => o.customerId === customerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getOrderById(id: string): Order | undefined {
  return getDb().orders.find((o) => o.id === id);
}

export function getContent(type: "page" | "news"): ContentPage[] {
  return getDb()
    .content.filter((c) => c.type === type && c.published)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function getContentBySlug(slug: string): ContentPage | undefined {
  return getDb().content.find((c) => c.slug === slug);
}

export function getSettings() {
  return getDb().settings;
}

export function getBusinessTypes() {
  return getDb().businessTypes;
}

export function getPriceGroups() {
  return getDb().priceGroups;
}
