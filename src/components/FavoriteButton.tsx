"use client";

import { toggleFavorite } from "@/app/actions/account";

export function FavoriteButton({
  productId,
  active,
  back = "/",
}: {
  productId: string;
  active: boolean;
  back?: string;
}) {
  return (
    <form action={toggleFavorite}>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="back" value={back} />
      <button
        type="submit"
        title={active ? "Убрать из избранного" : "В избранное"}
        aria-label={active ? "Убрать из избранного" : "В избранное"}
        className={`flex h-8 w-8 items-center justify-center rounded-full border border-[#e6eaf0] bg-white/90 text-base ${
          active ? "text-rose-500" : "text-ink-500 hover:text-rose-500"
        }`}
      >
        {active ? "♥" : "♡"}
      </button>
    </form>
  );
}
