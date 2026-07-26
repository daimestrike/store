import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/CheckoutForm";
import { Breadcrumbs, EmptyState } from "@/components/ui";
import { currentCustomer } from "@/lib/auth";
import { getCartView } from "@/lib/cart";
import { rub } from "@/lib/format";
import { getSettings } from "@/lib/repo";

export const metadata: Metadata = { title: "Оформление заявки", robots: { index: false } };

export default async function CheckoutPage() {
  const customer = await currentCustomer();
  if (!customer) redirect("/login?next=/checkout");

  const cart = await getCartView();
  if (!cart.lines.length) {
    return (
      <div className="container-page py-2 pb-10">
        <Breadcrumbs items={[{ href: "/cart", label: "Корзина" }, { label: "Оформление" }]} />
        <EmptyState title="Корзина пуста" description="Добавьте позиции, чтобы оформить заявку.">
          <Link href="/catalog" className="btn btn-primary">В каталог</Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ href: "/cart", label: "Корзина" }, { label: "Оформление заявки" }]} />
      <h1 className="text-2xl font-black text-ink-900">Оформление заявки</h1>
      <p className="mt-1 text-sm text-ink-500">
        {cart.count} позиций на {rub(cart.subtotal)} · заявка уходит менеджеру на подтверждение
      </p>

      <div className="mt-5">
        <CheckoutForm customer={customer} zones={getSettings().deliveryZones} subtotal={cart.subtotal} />
      </div>
    </div>
  );
}
