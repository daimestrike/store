"use client";

import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { addToCart } from "@/app/actions/cart";
import { packWord, rub } from "@/lib/format";

interface LadderStep {
  packs: number;
  unitPrice: number;
}

function SubmitButton({ compact, disabled }: { compact?: boolean; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={`btn btn-accent ${compact ? "btn-sm w-full" : "w-full sm:w-auto"} disabled:opacity-60`}
    >
      {pending ? "Добавляем…" : "В корзину"}
    </button>
  );
}

export function AddToCartForm({
  productId,
  packQty,
  packUnit,
  minPacks,
  ladder,
  compact = false,
  outOfStock = false,
}: {
  productId: string;
  packQty: number;
  packUnit: string;
  minPacks: number;
  ladder: LadderStep[];
  compact?: boolean;
  outOfStock?: boolean;
}) {
  const [packs, setPacks] = useState(minPacks);

  const unitPrice = useMemo(() => {
    const applicable = [...ladder].filter((s) => packs >= s.packs).sort((a, b) => b.packs - a.packs)[0];
    return applicable?.unitPrice ?? ladder[0]?.unitPrice ?? 0;
  }, [ladder, packs]);

  const total = Math.round(unitPrice * packQty * packs * 100) / 100;
  const step = (delta: number) => setPacks((p) => Math.max(minPacks, Math.min(9999, p + delta)));

  return (
    <form action={addToCart} className={compact ? "space-y-2" : "space-y-3"}>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="packs" value={packs} />
      <div className="flex items-center gap-2">
        <div className="flex items-center rounded-lg border border-[#d8dfe8] bg-white">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Уменьшить количество"
            className="px-3 py-2 text-lg leading-none text-ink-500 hover:text-brand-600"
          >
            −
          </button>
          <input
            type="number"
            min={minPacks}
            value={packs}
            onChange={(e) => setPacks(Math.max(minPacks, Number(e.target.value) || minPacks))}
            aria-label={`Количество, ${packUnit}`}
            className="w-14 border-x border-[#e6eaf0] py-2 text-center text-sm font-semibold outline-none"
          />
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Увеличить количество"
            className="px-3 py-2 text-lg leading-none text-ink-500 hover:text-brand-600"
          >
            +
          </button>
        </div>
        <span className="text-xs text-ink-500">
          {packWord(packs, packUnit)} × {packQty} шт
        </span>
      </div>

      <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
        <span className="font-bold text-ink-900">{rub(total)}</span>
        <span className="text-xs text-ink-500">
          {rub(unitPrice)}/шт · {packs * packQty} шт
        </span>
      </div>

      <SubmitButton compact={compact} disabled={outOfStock} />
      {outOfStock && <p className="text-xs text-ink-500">Позиция под заказ — менеджер уточнит срок поставки.</p>}
    </form>
  );
}
