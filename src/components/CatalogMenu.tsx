"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export interface MenuSection {
  slug: string;
  title: string;
  children: Array<{ slug: string; title: string }>;
}

export function CatalogMenu({ sections }: { sections: MenuSection[] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(sections[0]?.slug ?? "");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onEsc);
    };
  }, []);

  const current = sections.find((s) => s.slug === active) ?? sections[0];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="btn btn-primary w-full sm:w-auto"
      >
        <span className="flex flex-col gap-[3px]">
          <span className="block h-[2px] w-4 bg-white" />
          <span className="block h-[2px] w-4 bg-white" />
          <span className="block h-[2px] w-4 bg-white" />
        </span>
        Каталог
      </button>

      {open && (
        <div className="absolute left-0 z-50 mt-2 w-[min(92vw,900px)] overflow-hidden rounded-xl border border-[#e6eaf0] bg-white shadow-xl">
          <div className="grid grid-cols-1 md:grid-cols-[280px_1fr]">
            <ul className="max-h-[70vh] overflow-y-auto border-b border-[#eef1f5] md:border-b-0 md:border-r">
              {sections.map((s) => (
                <li key={s.slug}>
                  <Link
                    href={`/catalog/${s.slug}`}
                    onMouseEnter={() => setActive(s.slug)}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between px-4 py-2.5 text-sm ${
                      active === s.slug ? "bg-brand-50 font-semibold text-brand-700" : "text-ink-700 hover:bg-[#f7f9fc]"
                    }`}
                  >
                    {s.title}
                    <span className="text-ink-500">›</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="max-h-[70vh] overflow-y-auto p-4">
              {current && (
                <>
                  <Link
                    href={`/catalog/${current.slug}`}
                    onClick={() => setOpen(false)}
                    className="text-sm font-bold text-ink-900 hover:text-brand-700"
                  >
                    {current.title}
                  </Link>
                  <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
                    {current.children.map((c) => (
                      <li key={c.slug}>
                        <Link
                          href={`/catalog/${current.slug}/${c.slug}`}
                          onClick={() => setOpen(false)}
                          className="block py-0.5 text-sm text-ink-500 hover:text-brand-700"
                        >
                          {c.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
