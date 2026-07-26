import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { updateOrderStatus } from "@/app/actions/admin";
import { canManageOrders, currentStaff } from "@/lib/auth";
import { ORDER_STATUS_LABEL, ORDER_STATUS_STYLE, formatDateTime, rub } from "@/lib/format";
import { getCustomerById, getOrderById, getPriceGroups, getStaffById } from "@/lib/repo";
import type { OrderStatus } from "@/lib/types";

const NEXT_STATUS: OrderStatus[] = ["new", "processing", "confirmed", "done", "canceled"];

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  if (!canManageOrders(await currentStaff())) redirect("/admin");
  const { id } = await params;
  const order = getOrderById(id);
  if (!order) notFound();

  const customer = getCustomerById(order.customerId);
  const group = getPriceGroups().find((g) => g.id === customer?.groupId);
  const manager = getStaffById(order.managerId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-black text-ink-900">Заявка {order.number}</h1>
          <div className="text-xs text-ink-500">
            от {formatDateTime(order.createdAt)}
            {manager ? ` · менеджер: ${manager.name}` : ""}
          </div>
        </div>
        <span className={`badge ${ORDER_STATUS_STYLE[order.status]}`}>{ORDER_STATUS_LABEL[order.status]}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <section className="card overflow-x-auto p-4">
            <h2 className="text-sm font-bold text-ink-900">Состав заявки</h2>
            <table className="table-basic mt-3 min-w-[640px]">
              <thead>
                <tr>
                  <th>Товар</th>
                  <th>Упаковок</th>
                  <th>Штук</th>
                  <th>Цена/шт</th>
                  <th>База</th>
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
                    <td className="font-semibold">{rub(i.unitPrice)}</td>
                    <td className="text-ink-500">{rub(i.basePrice)}</td>
                    <td className="font-semibold">{rub(i.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 flex flex-col items-end gap-1 border-t border-[#eef1f5] pt-3 text-sm">
              <div>Товары: <b>{rub(order.subtotal)}</b></div>
              <div>Доставка: <b>{order.deliveryCost ? rub(order.deliveryCost) : "бесплатно"}</b></div>
              <div className="text-base font-black">Итого: {rub(order.total)}</div>
            </div>
          </section>

          <section className="card p-4">
            <h2 className="text-sm font-bold text-ink-900">История</h2>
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
          </section>
        </div>

        <aside className="space-y-4">
          <section className="card p-4">
            <h2 className="text-sm font-bold text-ink-900">Обработка</h2>
            <form action={updateOrderStatus} className="mt-3 space-y-3">
              <input type="hidden" name="orderId" value={order.id} />
              <div>
                <label className="label" htmlFor="status">Статус</label>
                <select id="status" name="status" defaultValue={order.status} className="input">
                  {NEXT_STATUS.map((s) => (
                    <option key={s} value={s}>
                      {ORDER_STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="comment">Комментарий клиенту</label>
                <textarea id="comment" name="comment" rows={3} className="input" defaultValue="" placeholder="Счёт выставлен, отгрузка завтра" />
              </div>
              <button type="submit" className="btn btn-primary w-full">Сохранить и уведомить</button>
              <p className="text-xs text-ink-500">Клиенту уйдёт письмо об изменении статуса (outbox).</p>
            </form>
          </section>

          <section className="card p-4 text-sm">
            <h2 className="text-sm font-bold text-ink-900">Клиент</h2>
            <div className="mt-2 space-y-1 text-ink-500">
              <div className="font-medium text-ink-900">{order.contact.companyName}</div>
              <div>ИНН {order.contact.inn}</div>
              <div>{order.contact.contactName}, {order.contact.phone}</div>
              <div>{order.contact.email}</div>
              <div>{order.contact.address}</div>
              {group && <div>Ценовая группа: {group.title}</div>}
              {order.comment && <div className="text-ink-900">Комментарий: {order.comment}</div>}
              {customer && (
                <Link href={`/admin/customers?q=${encodeURIComponent(customer.inn)}`} className="link block">
                  Карточка клиента →
                </Link>
              )}
            </div>
          </section>

          <Link href="/admin/orders" className="btn btn-ghost w-full">К списку заявок</Link>
        </aside>
      </div>
    </div>
  );
}
