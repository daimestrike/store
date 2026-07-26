import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCartForm } from "@/components/AddToCartForm";
import { FavoriteButton } from "@/components/FavoriteButton";
import { ProductGrid } from "@/components/ProductGrid";
import { ProductThumb } from "@/components/ProductThumb";
import { Breadcrumbs, SectionHeading } from "@/components/ui";
import { currentCustomer } from "@/lib/auth";
import { BADGE_LABEL, STOCK_LABEL, packWord, rub } from "@/lib/format";
import { activePromos, priceLadder, resolvePrice } from "@/lib/pricing";
import { categoryPath, getProductBySlug, getSettings, relatedProducts } from "@/lib/repo";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: "Товар не найден" };
  return {
    title: `${product.title} оптом — артикул ${product.sku}`,
    description: `${product.title}: ${product.packQty} шт в упаковке, цена от ${product.price} ₽/шт, опт от 1 ${product.packUnit}. Наличие на складе, доставка по городу и краю.`,
    alternates: { canonical: `/product/${product.slug}` },
  };
}

const STOCK_STYLE: Record<string, string> = {
  in: "text-emerald-600",
  low: "text-amber-600",
  out: "text-ink-500",
};

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product || !product.active) notFound();

  const customer = await currentCustomer();
  const path = categoryPath(product.categoryId);
  const [section, sub] = path;
  const price = resolvePrice(product, product.minPacks, customer);
  const ladder = priceLadder(product, customer);
  const promos = activePromos(product);
  const related = relatedProducts(product);
  const settings = getSettings();
  const zones = settings.deliveryZones.filter((z) => z.freeFrom > 0);
  const isFavorite = customer?.favorites.includes(product.id) ?? false;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    sku: product.sku,
    description: product.description,
    brand: { "@type": "Brand", name: product.brand },
    category: sub?.title ?? section?.title,
    offers: {
      "@type": "Offer",
      price: price.unitPrice,
      priceCurrency: "RUB",
      availability:
        product.stock === "out" ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
      eligibleQuantity: {
        "@type": "QuantitativeValue",
        value: product.packQty,
        unitText: "шт в упаковке",
      },
    },
  };

  return (
    <div className="container-page py-2 pb-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <Breadcrumbs
        items={[
          { href: "/catalog", label: "Каталог" },
          ...(section ? [{ href: `/catalog/${section.slug}`, label: section.title }] : []),
          ...(section && sub ? [{ href: `/catalog/${section.slug}/${sub.slug}`, label: sub.title }] : []),
          { label: product.title },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[380px_1fr_320px]">
        <div>
          <div className="card relative p-4">
            <ProductThumb
              seed={product.slug}
              icon={section?.icon ?? "box"}
              src={product.images[0]}
              alt={product.title}
              ratio="aspect-square"
            />
            <div className="absolute left-5 top-5 flex flex-wrap gap-1">
              {product.badges.map((b) => (
                <span key={b} className="badge bg-brand-100 text-brand-700">
                  {BADGE_LABEL[b]}
                </span>
              ))}
            </div>
            <div className="absolute right-5 top-5">
              <FavoriteButton productId={product.id} active={isFavorite} back={`/product/${product.slug}`} />
            </div>
          </div>
        </div>

        <div>
          <h1 className="text-xl font-black text-ink-900 sm:text-2xl">{product.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-500">
            <span>Артикул: <b className="text-ink-900">{product.sku}</b></span>
            <span className={`font-semibold ${STOCK_STYLE[product.stock]}`}>{STOCK_LABEL[product.stock]}</span>
            {product.brand && <span>Бренд: {product.brand}</span>}
          </div>

          <div className="card mt-4 p-4">
            <div className="text-sm font-bold text-ink-900">Условия заказа</div>
            <ul className="mt-2 space-y-1 text-sm text-ink-500">
              <li>
                Минимальная партия — 1 {product.packUnit}, в {product.packUnit === "коробка" ? "коробке" : "упаковке"}{" "}
                <b className="text-ink-900">{product.packQty} шт</b>
              </li>
              <li>Шаг заказа кратен упаковке: 1, 2, 3 {packWord(3, product.packUnit)} и далее</li>
              {zones.map((z) => (
                <li key={z.code}>
                  {z.title} — бесплатно от {rub(z.freeFrom)}, иначе {rub(z.cost)}
                </li>
              ))}
            </ul>
          </div>

          <div className="card mt-4 p-4">
            <div className="text-sm font-bold text-ink-900">Характеристики</div>
            <table className="table-basic mt-2">
              <tbody>
                {product.size && (
                  <tr>
                    <td className="w-1/2 text-ink-500">Размер / объём</td>
                    <td className="font-medium">{product.size}</td>
                  </tr>
                )}
                {product.material && (
                  <tr>
                    <td className="w-1/2 text-ink-500">Материал</td>
                    <td className="font-medium">{product.material}</td>
                  </tr>
                )}
                {product.color && (
                  <tr>
                    <td className="text-ink-500">Цвет</td>
                    <td className="font-medium">{product.color}</td>
                  </tr>
                )}
                <tr>
                  <td className="text-ink-500">В упаковке</td>
                  <td className="font-medium">{product.packQty} шт</td>
                </tr>
                <tr>
                  <td className="text-ink-500">Единица отгрузки</td>
                  <td className="font-medium">{product.packUnit}</td>
                </tr>
                <tr>
                  <td className="text-ink-500">Категория</td>
                  <td className="font-medium">
                    {section && sub && (
                      <Link href={`/catalog/${section.slug}/${sub.slug}`} className="link">
                        {sub.title}
                      </Link>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="card mt-4 p-4">
            <div className="text-sm font-bold text-ink-900">Описание</div>
            <p className="mt-2 whitespace-pre-line text-sm text-ink-500">{product.description}</p>
          </div>
        </div>

        <aside className="lg:sticky lg:top-40 lg:self-start">
          <div className="card p-4">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-ink-900">{rub(price.unitPrice)}</span>
              <span className="text-sm text-ink-500">/шт</span>
              {price.unitPrice < price.basePrice && (
                <span className="text-sm text-ink-500 line-through">{rub(price.basePrice)}</span>
              )}
            </div>
            <div className="text-sm text-ink-500">
              {rub(price.unitPrice * product.packQty)} за {packWord(1, product.packUnit)} ({product.packQty} шт)
            </div>
            {price.kind !== "base" && (
              <div className="mt-1 text-xs font-semibold text-brand-600">{price.note}</div>
            )}

            <div className="mt-4">
              <AddToCartForm
                productId={product.id}
                packQty={product.packQty}
                packUnit={product.packUnit}
                minPacks={product.minPacks}
                ladder={ladder.map((l) => ({ packs: l.packs, unitPrice: l.unitPrice }))}
                outOfStock={false}
              />
            </div>

            {ladder.length > 1 && (
              <div className="mt-4 border-t border-[#eef1f5] pt-3">
                <div className="text-xs font-bold uppercase tracking-wide text-ink-500">Цена по объёму</div>
                <table className="table-basic mt-1">
                  <tbody>
                    {ladder.map((l) => (
                      <tr key={l.packs}>
                        <td className="text-ink-500">
                          от {l.packs} {packWord(l.packs, product.packUnit)}
                        </td>
                        <td className="text-right font-semibold">{rub(l.unitPrice)}/шт</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {promos.length > 0 && (
              <div className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {promos.map((p) => (
                  <div key={p.id}>
                    {p.comment}
                    {p.dateTo ? ` — до ${new Date(p.dateTo).toLocaleDateString("ru-RU")}` : ""}
                  </div>
                ))}
              </div>
            )}

            {!customer && (
              <div className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-800">
                <Link href="/login" className="font-semibold underline">
                  Войдите
                </Link>{" "}
                — покажем вашу индивидуальную цену и цену ценовой группы.
              </div>
            )}

            <div className="mt-3 text-xs text-ink-500">
              Заказ оформляется как заявка. Менеджер подтвердит наличие, финальную цену и выставит счёт.
            </div>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-10">
          <SectionHeading title="Рекомендуем" description="Похожие позиции из этой категории" />
          <ProductGrid products={related} customer={customer} back={`/product/${product.slug}`} />
        </section>
      )}
    </div>
  );
}
