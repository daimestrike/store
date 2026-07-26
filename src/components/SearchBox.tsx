"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface Suggestion {
  slug: string;
  title: string;
  sku: string;
  price: number;
  category: string;
}

export function SearchBox({ defaultValue = "" }: { defaultValue?: string }) {
  const [term, setTerm] = useState(defaultValue);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (term.trim().length < 2) {
      setItems([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(term)}`);
        if (!res.ok) return;
        const data = (await res.json()) as { items: Suggestion[] };
        setItems(data.items);
        setOpen(true);
      } catch {
        /* поиск не критичен для рендера страницы */
      }
    }, 180);
    return () => clearTimeout(t);
  }, [term]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div ref={boxRef} className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setOpen(false);
          router.push(`/search?q=${encodeURIComponent(term)}`);
        }}
        className="flex w-full"
        role="search"
      >
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          onFocus={() => items.length && setOpen(true)}
          placeholder="Поиск по названию или артикулу"
          aria-label="Поиск по каталогу"
          className="input rounded-r-none"
        />
        <button type="submit" className="btn btn-primary rounded-l-none px-4" aria-label="Найти">
          Найти
        </button>
      </form>

      {open && items.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1 overflow-hidden rounded-xl border border-[#e6eaf0] bg-white shadow-lg">
          {items.map((s) => (
            <Link
              key={s.slug}
              href={`/product/${s.slug}`}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between gap-3 border-b border-[#f0f2f6] px-3 py-2 text-sm last:border-0 hover:bg-brand-50"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium text-ink-900">{s.title}</span>
                <span className="block text-xs text-ink-500">
                  {s.sku} · {s.category}
                </span>
              </span>
              <span className="whitespace-nowrap text-xs font-semibold text-brand-700">{s.price} ₽/шт</span>
            </Link>
          ))}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              router.push(`/search?q=${encodeURIComponent(term)}`);
            }}
            className="w-full bg-[#f7f9fc] px-3 py-2 text-left text-xs font-semibold text-brand-700"
          >
            Показать все результаты
          </button>
        </div>
      )}
    </div>
  );
}
