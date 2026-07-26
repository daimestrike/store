"use client";

import { useRef } from "react";
import type { Facets } from "@/lib/repo";

export interface FilterValues {
  materials: string[];
  colors: string[];
  brands: string[];
  badges: string[];
  inStock: boolean;
  priceMin?: number;
  priceMax?: number;
  sort: string;
}

const BADGES = [
  { value: "new", label: "Новинки" },
  { value: "promo", label: "Акции" },
  { value: "best", label: "Лучшая цена" },
  { value: "special", label: "Спецпредложения" },
];

export function Filters({
  facets,
  values,
  action,
  hidden = {},
}: {
  facets: Facets;
  values: FilterValues;
  action: string;
  hidden?: Record<string, string>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const submit = () => formRef.current?.requestSubmit();

  const group = (
    title: string,
    name: string,
    options: Array<{ value: string; label?: string; count?: number }>,
    selected: string[],
  ) => {
    if (!options.length) return null;
    return (
      <fieldset className="border-t border-[#eef1f5] pt-3">
        <legend className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-500">{title}</legend>
        <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
          {options.map((o) => (
            <label key={o.value} className="flex cursor-pointer items-center gap-2 text-sm text-ink-700">
              <input
                type="checkbox"
                name={name}
                value={o.value}
                defaultChecked={selected.includes(o.value)}
                onChange={submit}
                className="h-4 w-4 rounded border-[#d8dfe8] accent-[#0f5fbd]"
              />
              <span className="flex-1">{o.label ?? o.value}</span>
              {o.count !== undefined && <span className="text-xs text-ink-500">{o.count}</span>}
            </label>
          ))}
        </div>
      </fieldset>
    );
  };

  return (
    <form ref={formRef} action={action} method="get" className="card space-y-4 p-4">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}

      <div>
        <label className="label" htmlFor="sort">
          Сортировка
        </label>
        <select id="sort" name="sort" defaultValue={values.sort} onChange={submit} className="input">
          <option value="popular">По популярности</option>
          <option value="price-asc">Сначала дешевле</option>
          <option value="price-desc">Сначала дороже</option>
          <option value="new">Сначала новые</option>
          <option value="title">По названию</option>
        </select>
      </div>

      <div className="border-t border-[#eef1f5] pt-3">
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-500">Цена за штуку, ₽</div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            name="priceMin"
            step="0.01"
            placeholder={String(facets.priceMin)}
            defaultValue={values.priceMin ?? ""}
            className="input"
            aria-label="Цена от"
          />
          <span className="text-ink-500">—</span>
          <input
            type="number"
            name="priceMax"
            step="0.01"
            placeholder={String(facets.priceMax)}
            defaultValue={values.priceMax ?? ""}
            className="input"
            aria-label="Цена до"
          />
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2 border-t border-[#eef1f5] pt-3 text-sm text-ink-700">
        <input
          type="checkbox"
          name="inStock"
          value="1"
          defaultChecked={values.inStock}
          onChange={submit}
          className="h-4 w-4 rounded border-[#d8dfe8] accent-[#0f5fbd]"
        />
        Только в наличии
      </label>

      {group("Спецпредложения", "badges", BADGES, values.badges)}
      {group("Материал", "materials", facets.materials, values.materials)}
      {group("Цвет", "colors", facets.colors, values.colors)}
      {group("Бренд", "brands", facets.brands, values.brands)}

      <div className="flex gap-2 border-t border-[#eef1f5] pt-3">
        <button type="submit" className="btn btn-primary btn-sm flex-1">
          Применить
        </button>
        <a href={action} className="btn btn-ghost btn-sm">
          Сбросить
        </a>
      </div>
    </form>
  );
}
