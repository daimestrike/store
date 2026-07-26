import Link from "next/link";
import { AddToCartForm } from "./AddToCartForm";
import { FavoriteButton } from "./FavoriteButton";
import { ProductThumb } from "./ProductThumb";
import { BADGE_LABEL, STOCK_LABEL, packWord, rub } from "@/lib/format";
import { priceLadder, resolvePrice } from "@/lib/pricing";
import { getCategoryById } from "@/lib/repo";
import type { Customer, Product } from "@/lib/types";

const BADGE_STYLE: Record<string, string> = {
  new: "bg-emerald-100 text-emerald-700",
  promo: "bg-rose-100 text-rose-700",
  best: "bg-brand-100 text-brand-700",
  special: "bg-amber-100 text-amber-700",
};

const STOCK_STYLE: Record<string, string> = {
  in: "text-emerald-600",
  low: "text-amber-600",
  out: "text-ink-500",
};

export function ProductCard({
  product,
  customer,
  isFavorite = false,
  back = "/",
}: {
  product: Product;
  customer: Customer | null;
  isFavorite?: boolean;
  back?: string;
}) {
  const price = resolvePrice(product, product.minPacks, customer);
  const ladder = priceLadder(product, customer);
  const icon = getCategoryById(product.categoryId)?.icon ?? "box";
  const discounted = price.unitPrice < price.basePrice;

  return (
    <article className="card flex flex-col p-3 transition hover:border-brand-300 hover:shadow-sm">
      <div className="relative">
        <Link href={`/product/${product.slug}`}>
          <ProductThumb seed={product.slug} icon={icon} src={product.images[0]} alt={product.title} />
        </Link>
        <div className="absolute left-1 top-1 flex flex-wrap gap-1">
          {product.badges.map((b) => (
            <span key={b} className={`badge ${BADGE_STYLE[b]}`}>
              {BADGE_LABEL[b]}
            </span>
          ))}
        </div>
        <div className="absolute right-1 top-1">
          <FavoriteButton productId={product.id} active={isFavorite} back={back} />
        </div>
      </div>

      <Link
        href={`/product/${product.slug}`}
        className="mt-3 line-clamp-2 text-sm font-semibold text-ink-900 hover:text-brand-700"
      >
        {product.title}
      </Link>

      <div className="mt-1 text-xs text-ink-500">
        Артикул {product.sku} · в {product.packUnit === "коробка" ? "коробке" : "упаковке"} {product.packQty} шт
      </div>

      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-lg font-bold text-ink-900">{rub(price.unitPrice)}</span>
        <span className="text-xs text-ink-500">/шт</span>
        {discounted && <span className="text-xs text-ink-500 line-through">{rub(price.basePrice)}</span>}
      </div>
      <div className="text-xs text-ink-500">
        {rub(price.unitPrice * product.packQty)} за {packWord(1, product.packUnit)}
      </div>
      {price.kind !== "base" && (
        <div className="mt-1 text-[11px] font-semibold text-brand-600">{price.note}</div>
      )}

      <div className={`mt-2 text-xs font-semibold ${STOCK_STYLE[product.stock]}`}>{STOCK_LABEL[product.stock]}</div>

      <div className="mt-auto pt-3">
        <AddToCartForm
          productId={product.id}
          packQty={product.packQty}
          packUnit={product.packUnit}
          minPacks={product.minPacks}
          ladder={ladder.map((l) => ({ packs: l.packs, unitPrice: l.unitPrice }))}
          compact
        />
      </div>
    </article>
  );
}
