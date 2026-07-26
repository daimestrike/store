"use client";

import { useState, useTransition } from "react";
import { setPacks } from "@/app/actions/cart";

export function CartQty({
  productId,
  packs,
  packQty,
  minPacks,
}: {
  productId: string;
  packs: number;
  packQty: number;
  minPacks: number;
}) {
  const [value, setValue] = useState(packs);
  const [pending, startTransition] = useTransition();

  const commit = (next: number) => {
    const v = Math.max(minPacks, Math.min(9999, Math.floor(next) || minPacks));
    setValue(v);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("productId", productId);
      fd.set("packs", String(v));
      await setPacks(fd);
    });
  };

  return (
    <div className={`flex items-center gap-2 ${pending ? "opacity-60" : ""}`}>
      <div className="flex items-center rounded-lg border border-[#d8dfe8] bg-white">
        <button
          type="button"
          onClick={() => commit(value - 1)}
          className="px-2.5 py-1.5 text-lg leading-none text-ink-500 hover:text-brand-600"
          aria-label="Уменьшить"
        >
          −
        </button>
        <input
          type="number"
          min={minPacks}
          value={value}
          onChange={(e) => setValue(Math.max(minPacks, Number(e.target.value) || minPacks))}
          onBlur={(e) => commit(Number(e.target.value))}
          className="w-12 border-x border-[#e6eaf0] py-1.5 text-center text-sm font-semibold outline-none"
          aria-label="Количество упаковок"
        />
        <button
          type="button"
          onClick={() => commit(value + 1)}
          className="px-2.5 py-1.5 text-lg leading-none text-ink-500 hover:text-brand-600"
          aria-label="Увеличить"
        >
          +
        </button>
      </div>
      <span className="whitespace-nowrap text-xs text-ink-500">= {value * packQty} шт</span>
    </div>
  );
}
