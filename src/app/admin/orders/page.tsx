import Link from "next/link";
import { redirect } from "next/navigation";
import { canManageOrders, currentStaff } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ORDER_STATUS_LABEL, ORDER_STATUS_STYLE, formatDateTime, rub } from "@/lib/format";
import type { SearchParams } from "@/lib/query-params";

import type { OrderStatus } from "@/lib/types";

const STATUSES: OrderStatus[] = ["new", "processing", "confirmed", "done", "canceled"];

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  if (!canManageOrders(await currentStaff())) redirect("/admin");
  const sp = await searchParams;
  const status = (Array.isArray(sp.status) ? sp.status[0] : sp.status) ?? "";
  const q = ((Array.isArray(sp.q) ? sp.q[0] : sp.q) ?? "").toLowerCase().trim();

  const orders = getDb()
    .orders.filter((o) => (!status || o.status === status) && (!q || `${o.number} ${o.contact.companyName} ${o.contact.inn}`.toLowerCase().includes(q)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const counts = STATUSES.map((s) => ({ s, n: getDb().orders.filter((o) => o.status === s).length }));

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-ink-900">Заявки</h1>

      <div className="flex flex-wrap gap-2">
        <Link href="/admin/orders" className={`btn btn-sm ${status ? "btn-ghost" : "btn-primary"}`}>
          Все ({getDb().orders.length})
        </Link>
        {counts.map(({ s, n }) => (
          <Link key={s} href={`/admin/orders?status=${s}`} className={`btn btn-sm ${status === s ? "btn-primary" : "btn-ghost"}`}>
            {ORDER_STATUS_LABEL[s]} ({n})
          </Link>
        ))}
      </div>

      <form method="get" action="/admin/orders" className="card flex flex-wrap gap-2 p-4">
        {status && <input type="hidden" name="status" value={status} />}
        <input name="q" defaultValue={q} placeholder="Номер заявки, компания или ИНН" className="input max-w-md" />
        <button type="submit" className="btn btn-primary btn-sm">Найти</button>
      </form>

      <div className="card overflow-x-auto p-4">
        <table className="table-basic min-w-[820px]">
          <thead>
            <tr>
              <th>Заявка</th>
              <th>Клиент</th>
              <th>Дата</th>
              <th>Позиций</th>
              <th>Сумма</th>
              <th>Статус</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>
                  <Link href={`/admin/orders/${o.id}`} className="font-semibold text-brand-700 hover:underline">
                    {o.number}
                  </Link>
                </td>
                <td>
                  <div className="font-medium text-ink-900">{o.contact.companyName}</div>
                  <div className="text-xs text-ink-500">
                    {o.contact.contactName} · {o.contact.phone}
                  </div>
                </td>
                <td className="text-ink-500">{formatDateTime(o.createdAt)}</td>
                <td>{o.items.length}</td>
                <td className="font-semibold">{rub(o.total)}</td>
                <td>
                  <span className={`badge ${ORDER_STATUS_STYLE[o.status]}`}>{ORDER_STATUS_LABEL[o.status]}</span>
                </td>
              </tr>
            ))}
            {!orders.length && (
              <tr>
                <td colSpan={6} className="text-ink-500">Заявок не найдено</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
