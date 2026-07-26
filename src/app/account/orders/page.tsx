import type { Metadata } from "next";
import Link from "next/link";
import { repeatOrder } from "@/app/actions/order";
import { EmptyState } from "@/components/ui";
import { currentCustomer } from "@/lib/auth";
import { ORDER_STATUS_LABEL, ORDER_STATUS_STYLE, formatDateTime, rub } from "@/lib/format";
import { ordersOfCustomer } from "@/lib/repo";

export const metadata: Metadata = { title: "Мои заявки", robots: { index: false } };

export default async function AccountOrdersPage() {
  const customer = (await currentCustomer())!;
  const orders = ordersOfCustomer(customer.id);

  if (!orders.length) {
    return (
      <EmptyState title="Заявок пока нет" description="Соберите корзину и отправьте первую заявку менеджеру.">
        <Link href="/catalog" className="btn btn-primary">В каталог</Link>
      </EmptyState>
    );
  }

  return (
    <div className="card overflow-x-auto p-4">
      <h1 className="text-base font-bold text-ink-900">Мои заявки</h1>
      <table className="table-basic mt-3 min-w-[640px]">
        <thead>
          <tr>
            <th>Заявка</th>
            <th>Дата</th>
            <th>Позиции</th>
            <th>Сумма</th>
            <th>Статус</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>
                <Link href={`/account/orders/${o.id}`} className="font-semibold text-brand-700 hover:underline">
                  {o.number}
                </Link>
              </td>
              <td className="text-ink-500">{formatDateTime(o.createdAt)}</td>
              <td className="text-ink-500">{o.items.length}</td>
              <td className="font-semibold">{rub(o.total)}</td>
              <td>
                <span className={`badge ${ORDER_STATUS_STYLE[o.status]}`}>{ORDER_STATUS_LABEL[o.status]}</span>
              </td>
              <td>
                <form action={repeatOrder}>
                  <input type="hidden" name="orderId" value={o.id} />
                  <button type="submit" className="btn btn-ghost btn-sm">Повторить</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
