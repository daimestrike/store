import { redirect } from "next/navigation";
import { deletePriceRule, savePriceRule, togglePriceRule } from "@/app/actions/admin";
import { canManageCatalog, currentStaff } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatDate, rub } from "@/lib/format";
import { getCatalogTree, getCategoryById, getCustomerById, getPriceGroups, getProductById } from "@/lib/repo";

const KIND_LABEL: Record<string, string> = {
  promo: "Акция",
  personal: "Индивидуальная цена",
  group: "Цена группы",
};

export default async function AdminPricesPage() {
  if (!canManageCatalog(await currentStaff())) redirect("/admin");
  const db = getDb();
  const groups = getPriceGroups();
  const tree = getCatalogTree();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-ink-900">Цены и акции</h1>

      <section className="card p-4">
        <h2 className="text-sm font-bold text-ink-900">Ценовые группы</h2>
        <p className="mt-1 text-xs text-ink-500">
          Скидка группы применяется к базовой цене. Итоговая цена — минимальная из базовой, ступенчатой, групповой,
          индивидуальной и акционной.
        </p>
        <table className="table-basic mt-3">
          <thead>
            <tr>
              <th>Группа</th>
              <th>Код</th>
              <th>Скидка</th>
              <th>Клиентов</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.id}>
                <td className="font-medium">{g.title}</td>
                <td className="font-mono text-xs text-ink-500">{g.code}</td>
                <td>{g.discountPercent}%</td>
                <td>{db.customers.filter((c) => c.groupId === g.id).length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card p-4">
        <h2 className="text-sm font-bold text-ink-900">Новое правило цены</h2>
        <form action={savePriceRule} className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="kind">Тип</label>
            <select id="kind" name="kind" className="input" defaultValue="promo">
              <option value="promo">Акция (для всех)</option>
              <option value="personal">Индивидуальная цена клиента</option>
              <option value="group">Цена ценовой группы</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="productId">Товар (ID) — или категория ниже</label>
            <input id="productId" name="productId" className="input" placeholder="p10001" />
          </div>
          <div>
            <label className="label" htmlFor="categoryId">Категория</label>
            <select id="categoryId" name="categoryId" className="input" defaultValue="">
              <option value="">—</option>
              {tree.map((s) => (
                <optgroup key={s.id} label={s.title}>
                  <option value={s.id}>{s.title} — весь раздел</option>
                  {s.children.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="customerId">Клиент (ID) — для индивидуальной</label>
            <select id="customerId" name="customerId" className="input" defaultValue="">
              <option value="">—</option>
              {db.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName} ({c.inn})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="groupId">Ценовая группа</label>
            <select id="groupId" name="groupId" className="input" defaultValue="">
              <option value="">—</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="comment">Комментарий</label>
            <input id="comment" name="comment" className="input" placeholder="Акция месяца" />
          </div>
          <div>
            <label className="label" htmlFor="price">Фиксированная цена, ₽/шт</label>
            <input id="price" name="price" type="number" step="0.01" min={0} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="discountPercent">Или скидка, %</label>
            <input id="discountPercent" name="discountPercent" type="number" step="1" min={0} max={90} className="input" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label" htmlFor="dateFrom">С</label>
              <input id="dateFrom" name="dateFrom" type="date" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="dateTo">По</label>
              <input id="dateTo" name="dateTo" type="date" className="input" />
            </div>
          </div>
          <div className="sm:col-span-3">
            <button type="submit" className="btn btn-primary btn-sm">Добавить правило</button>
          </div>
        </form>
      </section>

      <section className="card overflow-x-auto p-4">
        <h2 className="text-sm font-bold text-ink-900">Действующие правила</h2>
        <table className="table-basic mt-3 min-w-[820px]">
          <thead>
            <tr>
              <th>Тип</th>
              <th>Область</th>
              <th>Кому</th>
              <th>Значение</th>
              <th>Период</th>
              <th>Состояние</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {db.priceRules.map((r) => {
              const product = r.productId ? getProductById(r.productId) : null;
              const category = r.categoryId ? getCategoryById(r.categoryId) : null;
              const customer = r.customerId ? getCustomerById(r.customerId) : null;
              const group = r.groupId ? groups.find((g) => g.id === r.groupId) : null;
              return (
                <tr key={r.id}>
                  <td>{KIND_LABEL[r.kind]}</td>
                  <td className="text-ink-500">
                    {product?.title ?? category?.title ?? "—"}
                    {r.comment && <div className="text-xs">{r.comment}</div>}
                  </td>
                  <td className="text-ink-500">{customer?.companyName ?? group?.title ?? "все клиенты"}</td>
                  <td className="font-semibold">
                    {r.price !== null ? rub(r.price) : r.discountPercent ? `−${r.discountPercent}%` : "—"}
                  </td>
                  <td className="text-xs text-ink-500">
                    {r.dateFrom ? formatDate(r.dateFrom) : "без ограничений"}
                    {r.dateTo ? ` — ${formatDate(r.dateTo)}` : ""}
                  </td>
                  <td>{r.active ? "Активно" : <span className="text-ink-500">Выключено</span>}</td>
                  <td>
                    <div className="flex gap-2">
                      <form action={togglePriceRule}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="text-xs text-ink-500 hover:text-brand-700">
                          {r.active ? "Выключить" : "Включить"}
                        </button>
                      </form>
                      <form action={deletePriceRule}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="text-xs text-ink-500 hover:text-rose-600">Удалить</button>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!db.priceRules.length && (
              <tr>
                <td colSpan={7} className="text-ink-500">Правил пока нет</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
