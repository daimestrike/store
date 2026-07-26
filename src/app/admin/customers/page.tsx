import Link from "next/link";
import { redirect } from "next/navigation";
import { updateCustomer } from "@/app/actions/admin";
import { canManageOrders, currentStaff } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatDate, rub } from "@/lib/format";
import type { SearchParams } from "@/lib/query-params";
import { getPriceGroups, ordersOfCustomer } from "@/lib/repo";

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  if (!canManageOrders(await currentStaff())) redirect("/admin");
  const sp = await searchParams;
  const q = ((Array.isArray(sp.q) ? sp.q[0] : sp.q) ?? "").toLowerCase().trim();
  const groups = getPriceGroups();

  const customers = getDb().customers.filter(
    (c) => !q || `${c.companyName} ${c.inn} ${c.email} ${c.contactName}`.toLowerCase().includes(q),
  );

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-ink-900">Клиенты</h1>

      <form method="get" action="/admin/customers" className="card flex flex-wrap gap-2 p-4">
        <input name="q" defaultValue={q} placeholder="Компания, ИНН, e-mail" className="input max-w-md" />
        <button type="submit" className="btn btn-primary btn-sm">Найти</button>
        <Link href="/admin/customers" className="btn btn-ghost btn-sm">Сбросить</Link>
      </form>

      <div className="space-y-3">
        {customers.map((c) => {
          const orders = ordersOfCustomer(c.id);
          const sum = orders.filter((o) => o.status !== "canceled").reduce((s, o) => s + o.total, 0);
          return (
            <section key={c.id} className="card p-4">
              <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-ink-900">{c.companyName}</h2>
                    {c.status === "blocked" && <span className="badge bg-rose-100 text-rose-700">Заблокирован</span>}
                  </div>
                  <div className="mt-1 grid gap-1 text-sm text-ink-500 sm:grid-cols-2">
                    <div>{c.legalForm}, ИНН {c.inn}{c.kpp ? ` / КПП ${c.kpp}` : ""}</div>
                    <div>{c.contactName}, {c.phone}</div>
                    <div>{c.email}</div>
                    <div>Регистрация: {formatDate(c.createdAt)}</div>
                    <div className="sm:col-span-2">{c.legalAddress}</div>
                  </div>
                  <div className="mt-2 text-sm">
                    Заявок: <b>{orders.length}</b> на <b>{rub(sum)}</b>
                    {orders[0] && (
                      <>
                        {" · последняя "}
                        <Link href={`/admin/orders/${orders[0].id}`} className="link">
                          {orders[0].number}
                        </Link>
                      </>
                    )}
                  </div>
                  {c.addresses.length > 0 && (
                    <div className="mt-2 text-xs text-ink-500">
                      Адреса: {c.addresses.map((a) => `${a.city}, ${a.street}`).join(" · ")}
                    </div>
                  )}
                </div>

                <form action={updateCustomer} className="space-y-2 border-t border-[#eef1f5] pt-3 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
                  <input type="hidden" name="customerId" value={c.id} />
                  <div>
                    <label className="label" htmlFor={`group-${c.id}`}>Ценовая группа</label>
                    <select id={`group-${c.id}`} name="groupId" defaultValue={c.groupId ?? ""} className="input">
                      <option value="">Без группы</option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.title} (−{g.discountPercent}%)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor={`note-${c.id}`}>Заметка менеджера</label>
                    <textarea id={`note-${c.id}`} name="managerNote" rows={2} defaultValue={c.managerNote} className="input" />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-ink-700">
                    <input type="checkbox" name="blocked" defaultChecked={c.status === "blocked"} className="h-4 w-4 accent-[#0f5fbd]" />
                    Заблокировать доступ
                  </label>
                  <button type="submit" className="btn btn-primary btn-sm w-full">Сохранить</button>
                </form>
              </div>
            </section>
          );
        })}
        {!customers.length && <div className="card p-6 text-sm text-ink-500">Клиенты не найдены</div>}
      </div>
    </div>
  );
}
