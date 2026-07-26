import type { Metadata } from "next";
import { addAddress, removeAddress } from "@/app/actions/account";
import { ProfileForm } from "@/components/ProfileForm";
import { currentCustomer } from "@/lib/auth";
import { ORDER_STATUS_LABEL, formatDate, rub } from "@/lib/format";
import { getSettings, ordersOfCustomer } from "@/lib/repo";

export const metadata: Metadata = { title: "Личный кабинет", robots: { index: false } };

export default async function AccountPage() {
  const customer = (await currentCustomer())!;
  const zones = getSettings().deliveryZones;
  const zoneLabel = (code: string) => zones.find((z) => z.code === code)?.title ?? code;
  const orders = ordersOfCustomer(customer.id);
  const totalSum = orders.filter((o) => o.status !== "canceled").reduce((s, o) => s + o.total, 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <div className="text-xs text-ink-500">Заявок всего</div>
          <div className="text-xl font-black text-ink-900">{orders.length}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-ink-500">Сумма заявок</div>
          <div className="text-xl font-black text-ink-900">{rub(totalSum)}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-ink-500">Последняя заявка</div>
          <div className="text-sm font-bold text-ink-900">
            {orders[0] ? `${orders[0].number} · ${ORDER_STATUS_LABEL[orders[0].status]}` : "—"}
          </div>
          {orders[0] && <div className="text-xs text-ink-500">{formatDate(orders[0].createdAt)}</div>}
        </div>
      </div>

      <section className="card p-5">
        <h2 className="text-base font-bold text-ink-900">Профиль и реквизиты</h2>
        <div className="mt-4">
          <ProfileForm customer={customer} />
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-base font-bold text-ink-900">Адреса доставки</h2>
        <div className="mt-3 space-y-2">
          {customer.addresses.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e6eaf0] p-3">
              <div className="text-sm">
                <div className="font-semibold text-ink-900">{a.title}</div>
                <div className="text-ink-500">
                  {a.city}, {a.street} · {zoneLabel(a.zone)}
                  {a.comment ? ` · ${a.comment}` : ""}
                </div>
              </div>
              <form action={removeAddress}>
                <input type="hidden" name="addressId" value={a.id} />
                <button type="submit" className="text-xs text-ink-500 hover:text-rose-600">Удалить</button>
              </form>
            </div>
          ))}
          {!customer.addresses.length && <p className="text-sm text-ink-500">Адреса не добавлены.</p>}
        </div>

        <form action={addAddress} className="mt-4 grid gap-3 border-t border-[#eef1f5] pt-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="title">Название</label>
            <input id="title" name="title" className="input" placeholder="Основной склад" />
          </div>
          <div>
            <label className="label" htmlFor="zone">Зона</label>
            <select id="zone" name="zone" className="input" defaultValue="city">
              {zones.map((z) => (
                <option key={z.code} value={z.code}>
                  {z.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="city">Город</label>
            <input id="city" name="city" required className="input"  />
          </div>
          <div>
            <label className="label" htmlFor="street">Улица, дом</label>
            <input id="street" name="street" required className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="comment">Комментарий</label>
            <input id="comment" name="comment" className="input" placeholder="Время разгрузки, контакт на месте" />
          </div>
          <div>
            <button type="submit" className="btn btn-ghost">Добавить адрес</button>
          </div>
        </form>
      </section>
    </div>
  );
}
