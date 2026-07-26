import { redirect } from "next/navigation";
import { saveSettings } from "@/app/actions/admin";
import { currentStaff } from "@/lib/auth";
import { getSettings } from "@/lib/repo";

export default async function AdminSettingsPage() {
  const staff = await currentStaff();
  if (!staff || staff.role !== "admin") redirect("/admin");
  const s = getSettings();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-ink-900">Настройки магазина</h1>

      <form action={saveSettings} className="card space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="shopName">Название магазина</label>
            <input id="shopName" name="shopName" defaultValue={s.shopName} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="phone">Телефон для заявок</label>
            <input id="phone" name="phone" defaultValue={s.phone} className="input" placeholder="+7 000 000-00-00" />
          </div>
          <div>
            <label className="label" htmlFor="email">E-mail магазина</label>
            <input id="email" name="email" defaultValue={s.email} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="managerEmail">E-mail для новых заявок</label>
            <input id="managerEmail" name="managerEmail" defaultValue={s.managerEmail} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="address">Адрес склада</label>
            <input id="address" name="address" defaultValue={s.address} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="workHours">Режим работы</label>
            <input id="workHours" name="workHours" defaultValue={s.workHours} className="input" placeholder="Пн–Пт 8:00–18:00" />
          </div>
        </div>

        <div className="border-t border-[#eef1f5] pt-4">
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-500">Зоны и пороги доставки</div>
          <div className="space-y-3">
            {s.deliveryZones.map((z) => (
              <div key={z.code} className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="label" htmlFor={`title-${z.code}`}>Название зоны</label>
                  <input id={`title-${z.code}`} name={`title-${z.code}`} defaultValue={z.title} className="input" />
                </div>
                <div>
                  <label className="label" htmlFor={`freeFrom-${z.code}`}>Бесплатно от, ₽</label>
                  <input
                    id={`freeFrom-${z.code}`}
                    name={`freeFrom-${z.code}`}
                    type="number"
                    min={0}
                    defaultValue={z.freeFrom}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor={`cost-${z.code}`}>Стоимость, ₽</label>
                  <input id={`cost-${z.code}`} name={`cost-${z.code}`} type="number" min={0} defaultValue={z.cost} className="input" />
                </div>
                <div>
                  <label className="label" htmlFor={`note-${z.code}`}>Примечание</label>
                  <input id={`note-${z.code}`} name={`note-${z.code}`} defaultValue={z.note} className="input" />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-500">
            Порог «бесплатно от» = 0 означает, что доставка в этой зоне всегда бесплатна (например, самовывоз).
          </p>
        </div>

        <div className="border-t border-[#eef1f5] pt-4">
          <button type="submit" className="btn btn-primary">Сохранить настройки</button>
        </div>
      </form>
    </div>
  );
}
