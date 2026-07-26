import type { FilterValues } from "@/components/Filters";
import type { SortKey } from "./repo";

export type SearchParams = Record<string, string | string[] | undefined>;

function list(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function num(value: string | string[] | undefined): number | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  if (v === undefined || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export interface ParsedFilters {
  values: FilterValues;
  page: number;
  search: string;
}

export function parseFilters(sp: SearchParams): ParsedFilters {
  const sortRaw = Array.isArray(sp.sort) ? sp.sort[0] : sp.sort;
  const allowed: SortKey[] = ["popular", "price-asc", "price-desc", "new", "title"];
  const sort = (allowed as string[]).includes(sortRaw ?? "") ? (sortRaw as SortKey) : "popular";
  return {
    values: {
      materials: list(sp.materials),
      colors: list(sp.colors),
      brands: list(sp.brands),
      badges: list(sp.badges),
      inStock: list(sp.inStock).includes("1"),
      priceMin: num(sp.priceMin),
      priceMax: num(sp.priceMax),
      sort,
    },
    page: Math.max(1, num(sp.page) ?? 1),
    search: (Array.isArray(sp.q) ? sp.q[0] : sp.q) ?? "",
  };
}

/** Ссылка на страницу пагинации с сохранением фильтров. */
export function pageHref(base: string, sp: SearchParams, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (key === "page" || value === undefined) continue;
    for (const v of Array.isArray(value) ? value : [value]) params.append(key, v);
  }
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}
