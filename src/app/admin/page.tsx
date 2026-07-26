import Link from "next/link";
import { currentStaff } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ORDER_STATUS_LABEL, formatDateTime, rub } from "@/lib/format";

export default async function AdminPage() {
  const staff = (await currentStaff())!;
  const db = getDb();
  const orders = [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const openOrders = orders.filter((o) => o.status === "new" || o.status === "processing");
  const revenue = orders.filter((o) => o.status !== "canceled").reduce((s, o) => s + o.total, 0);
  const lowStock = db.products.filter((p) => p.stock !== "in").length;

  const stats: Array<[string, string | number, string?]> = [
    ["Товаров", db.products.length, "/admin/products"],
    ["Заявок в работе", openOrders.length, "/admin/orders"],
    ["Клиентов", db.customers.length, "/admin/customers"],
    ["Сумма заявок", rub(revenue)],
    ["Правил цен", db.priceRules.filter((r) => r.active).length, "/admin/prices"],
    ["Не в наличии", lowStock, "/admin/products?stock=out"],
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-ink-900">Сводка</h1>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map(([label, value, href]) => {
          const content = (
            <>
              <div className="text-xs text-ink-500">{label}</div>
              <div className="text-lg font-black text-ink-900">{value}</div>
            </>
          );
          return href ? (
            <Link key={label} href={href} className="card p-4 hover:border-brand-300">
              {content}
            </Link>
          ) : (
            <div key={label} className="card p-4">
              {content}
            </div>
          );
        })}
      </div>

      <section className="card overflow-x-auto p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-ink-900">Последние заявки</h2>
          <Link href="/admin/orders" className="link text-sm font-semibold">
            Все заявки →
          </Link>
        </div>
        <table className="table-basic mt-3 min-w-[640px]">
          <thead>
            <tr>
              <th>Заявка</th>
              <th>Клиент</th>
              <th>Дата</th>
              <th>Сумма</th>
              <th>Статус</th>
            </tr>
          </thead>
          <tbody>
            {orders.slice(0, 8).map((o) => (
              <tr key={o.id}>
                <td>
                  <Link href={`/admin/orders/${o.id}`} className="font-semibold text-brand-700 hover:underline">
                    {o.number}
                  </Link>
                </td>
                <td>{o.contact.companyName}</td>
                <td className="text-ink-500">{formatDateTime(o.createdAt)}</td>
                <td className="font-semibold">{rub(o.total)}</td>
                <td>{ORDER_STATUS_LABEL[o.status]}</td>
              </tr>
            ))}
            {!orders.length && (
              <tr>
                <td colSpan={5} className="text-ink-500">
                  Заявок пока нет
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="card p-4">
        <h2 className="text-base font-bold text-ink-900">Уведомления (outbox)</h2>
        <p className="mt-1 text-xs text-ink-500">
          MVP-транспорт: письма складываются здесь. Подключение SMTP или мессенджеров — замена <code>src/lib/mail.ts</code>.
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          {db.outbox.slice(0, 10).map((m) => (
            <li key={m.id} className="border-b border-[#eef1f5] pb-2 last:border-0">
              <div className="font-medium text-ink-900">{m.subject}</div>
              <div className="text-xs text-ink-500">
                → {m.to} · {formatDateTime(m.createdAt)}
              </div>
            </li>
          ))}
          {!db.outbox.length && <li className="text-ink-500">Пока нет отправленных уведомлений</li>}
        </ul>
      </section>

      {staff.role === "admin" && (
        <section className="card p-4">
          <h2 className="text-base font-bold text-ink-900">Сотрудники</h2>
          <table className="table-basic mt-3">
            <thead>
              <tr>
                <th>Имя</th>
                <th>E-mail</th>
                <th>Роль</th>
              </tr>
            </thead>
            <tbody>
              {db.staff.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td className="text-ink-500">{s.email}</td>
                  <td>{s.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
