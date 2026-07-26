import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelOrder, repeatOrder } from "@/app/actions/order";
import { Alert } from "@/components/ui";
import { currentCustomer } from "@/lib/auth";
import { ORDER_STATUS_LABEL, ORDER_STATUS_STYLE, formatDateTime, rub } from "@/lib/format";
import type { SearchParams } from "@/lib/query-params";
import { getOrderById } from "@/lib/repo";


export const metadata: Metadata = { title: "Заявка", robots: { index: false } };

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const customer = (await currentCustomer())!;
  const order = getOrderById(id);
  if (!order || order.customerId !== customer.id) notFound();

  return (
    <div className="space-y-4">
      {sp.created && (
        <Alert kind="success">
          Заявка {order.number} принята. Менеджер свяжется для подтверждения наличия и выставит счёт.
        </Alert>
      )}

      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-black text-ink-900">Заявка {order.number}</h1>
            <div className="text-xs text-ink-500">от {formatDateTime(order.createdAt)}</div>
          </div>
          <span className={`badge ${ORDER_STATUS_STYLE[order.status]}`}>{ORDER_STATUS_LABEL[order.status]}</span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="table-basic min-w-[600px]">
            <thead>
              <tr>
                <th>Товар</th>
                <th>Упаковок</th>
                <th>Штук</th>
                <th>Цена/шт</th>
                <th>Сумма</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={i.productId}>
                  <td>
                    <div className="font-medium text-ink-900">{i.title}</div>
                    <div className="text-xs text-ink-500">
                      {i.sku} · {i.priceNote}
                    </div>
                  </td>
                  <td>{i.packs}</td>
                  <td>{i.units}</td>
                  <td>{rub(i.unitPrice)}</td>
                  <td className="font-semibold">{rub(i.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 grid gap-4 border-t border-[#eef1f5] pt-4 sm:grid-cols-2">
          <div className="text-sm">
            <div className="text-xs font-bold uppercase tracking-wide text-ink-500">Доставка и контакты</div>
            <div className="mt-2 space-y-1 text-ink-500">
              <div>{order.contact.companyName}, ИНН {order.contact.inn}</div>
              <div>{order.contact.contactName}, {order.contact.phone}</div>
              <div>{order.contact.address}</div>
              {order.comment && <div>Комментарий: {order.comment}</div>}
              {order.managerComment && <div className="text-ink-900">Менеджер: {order.managerComment}</div>}
            </div>
          </div>
          <div className="text-sm">
            <div className="flex justify-between"><span className="text-ink-500">Товары</span><span>{rub(order.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-ink-500">Доставка</span><span>{order.deliveryCost ? rub(order.deliveryCost) : "бесплатно"}</span></div>
            <div className="mt-2 flex justify-between border-t border-[#eef1f5] pt-2 text-base font-black">
              <span>Итого</span><span>{rub(order.total)}</span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#eef1f5] pt-4">
          <form action={repeatOrder}>
            <input type="hidden" name="orderId" value={order.id} />
            <button type="submit" className="btn btn-primary btn-sm">Повторить заказ</button>
          </form>
          {order.status !== "done" && order.status !== "canceled" && (
            <form action={cancelOrder}>
              <input type="hidden" name="orderId" value={order.id} />
              <button type="submit" className="btn btn-ghost btn-sm">Отменить заявку</button>
            </form>
          )}
          <Link href="/account/orders" className="btn btn-ghost btn-sm">К списку заявок</Link>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="text-sm font-bold text-ink-900">История статусов</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {order.history.map((h, i) => (
            <li key={i} className="flex flex-wrap gap-2 text-ink-500">
              <span className="text-ink-900">{formatDateTime(h.at)}</span>
              <span className={`badge ${ORDER_STATUS_STYLE[h.status]}`}>{ORDER_STATUS_LABEL[h.status]}</span>
              <span>{h.author}</span>
              <span>— {h.comment}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
