import type { Metadata } from "next";
import Link from "next/link";
import { clearCart, removeFromCart } from "@/app/actions/cart";
import { CartQty } from "@/components/CartQty";
import { ProductThumb } from "@/components/ProductThumb";
import { Alert, Breadcrumbs, EmptyState } from "@/components/ui";
import { currentCustomer } from "@/lib/auth";
import { getCartView } from "@/lib/cart";
import { deliveryOverview } from "@/lib/delivery";
import { packWord, rub } from "@/lib/format";
import { getCategoryById } from "@/lib/repo";

export const metadata: Metadata = {
  title: "Корзина",
  robots: { index: false },
};

export default async function CartPage() {
  const [cart, customer] = await Promise.all([getCartView(), currentCustomer()]);
  const zones = deliveryOverview(cart.subtotal);

  if (!cart.lines.length) {
    return (
      <div className="container-page py-2 pb-10">
        <Breadcrumbs items={[{ label: "Корзина" }]} />
        <h1 className="mb-4 text-2xl font-black text-ink-900">Корзина</h1>
        <EmptyState
          title="Корзина пуста"
          description="Добавьте позиции из каталога. Количество указывается коробками — шаг заказа кратен упаковке."
        >
          <Link href="/catalog" className="btn btn-primary">
            Перейти в каталог
          </Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ label: "Корзина" }]} />
      <h1 className="text-2xl font-black text-ink-900">Корзина</h1>
      <p className="mt-1 text-sm text-ink-500">
        {cart.count} позиций · {cart.totalPacks} упаковок · {cart.totalUnits} шт
      </p>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {cart.lines.map((line) => {
            const icon = getCategoryById(line.product.categoryId)?.icon ?? "box";
            return (
              <article key={line.product.id} className="card p-3">
                <div className="flex gap-3">
                  <Link href={`/product/${line.product.slug}`} className="shrink-0">
                    <ProductThumb
                      seed={line.product.slug}
                      icon={icon}
                      src={line.product.images[0]}
                      alt={line.product.title}
                      ratio="aspect-square"
                      className="h-20 w-20"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/product/${line.product.slug}`}
                          className="text-sm font-semibold text-ink-900 hover:text-brand-700"
                        >
                          {line.product.title}
                        </Link>
                        <div className="mt-0.5 text-xs text-ink-500">
                          Артикул {line.product.sku} · в {line.product.packUnit === "коробка" ? "коробке" : "упаковке"}{" "}
                          {line.product.packQty} шт
                        </div>
                        {line.priceKind !== "base" && (
                          <div className="mt-1 text-[11px] font-semibold text-brand-600">{line.priceNote}</div>
                        )}
                      </div>
                      <form action={removeFromCart}>
                        <input type="hidden" name="productId" value={line.product.id} />
                        <button type="submit" className="text-xs text-ink-500 hover:text-rose-600">
                          Удалить
                        </button>
                      </form>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <CartQty
                        productId={line.product.id}
                        packs={line.packs}
                        packQty={line.product.packQty}
                        minPacks={line.product.minPacks}
                      />
                      <div className="text-right">
                        <div className="text-sm font-bold text-ink-900">{rub(line.total)}</div>
                        <div className="text-xs text-ink-500">
                          {rub(line.unitPrice)}/шт · {rub(line.packPrice)} за {packWord(1, line.product.packUnit)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          <form action={clearCart}>
            <button type="submit" className="btn btn-ghost btn-sm">
              Очистить корзину
            </button>
          </form>
        </div>

        <aside className="lg:sticky lg:top-40 lg:self-start">
          <div className="card p-4">
            <div className="flex justify-between text-sm">
              <span className="text-ink-500">Товары</span>
              <span className="font-semibold">{rub(cart.subtotal)}</span>
            </div>
            {cart.savings > 0 && (
              <div className="mt-1 flex justify-between text-sm">
                <span className="text-ink-500">Ваша экономия</span>
                <span className="font-semibold text-emerald-600">−{rub(cart.savings)}</span>
              </div>
            )}

            <div className="mt-4 border-t border-[#eef1f5] pt-3">
              <div className="text-xs font-bold uppercase tracking-wide text-ink-500">Доставка</div>
              <ul className="mt-2 space-y-2 text-sm">
                {zones.map((z) => (
                  <li key={z.zone} className="flex items-start justify-between gap-2">
                    <span className="text-ink-500">{z.title}</span>
                    <span className={`whitespace-nowrap font-semibold ${z.free ? "text-emerald-600" : "text-ink-900"}`}>
                      {z.free ? "бесплатно" : rub(z.cost)}
                    </span>
                  </li>
                ))}
              </ul>
              {zones
                .filter((z) => !z.free && z.shortfall > 0)
                .map((z) => (
                  <div key={z.zone} className="mt-2">
                    <Alert kind="warn">
                      До бесплатной доставки «{z.title.toLowerCase()}» не хватает <b>{rub(z.shortfall)}</b>
                    </Alert>
                  </div>
                ))}
            </div>

            <div className="mt-4 flex items-baseline justify-between border-t border-[#eef1f5] pt-3">
              <span className="text-sm text-ink-500">Итого (без доставки)</span>
              <span className="text-xl font-black text-ink-900">{rub(cart.subtotal)}</span>
            </div>

            <div className="mt-4">
              {customer ? (
                <Link href="/checkout" className="btn btn-accent w-full">
                  Оформить заявку
                </Link>
              ) : (
                <>
                  <Link href="/login?next=/checkout" className="btn btn-accent w-full">
                    Войти и оформить
                  </Link>
                  <Link href="/register?next=/checkout" className="btn btn-ghost mt-2 w-full">
                    Зарегистрироваться
                  </Link>
                  <p className="mt-2 text-xs text-ink-500">
                    Оформление доступно юридическим лицам и ИП после регистрации.
                  </p>
                </>
              )}
            </div>

            <p className="mt-3 text-xs text-ink-500">
              Заказ оформляется как заявка. Финальную цену и счёт подтверждает менеджер.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
