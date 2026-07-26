import Link from "next/link";
import { redirect } from "next/navigation";
import { Pagination } from "@/components/ui";
import { canManageCatalog, currentStaff } from "@/lib/auth";
import { STOCK_LABEL, rub } from "@/lib/format";
import { pageHref, type SearchParams } from "@/lib/query-params";
import { getCategoryById, getCatalogTree, queryProducts } from "@/lib/repo";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  if (!canManageCatalog(await currentStaff())) redirect("/admin");
  const sp = await searchParams;
  const q = one(sp.q);
  const categoryId = one(sp.categoryId);
  const stock = one(sp.stock);
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const result = queryProducts({
    search: q,
    categoryIds: categoryId ? [categoryId] : undefined,
    page,
    perPage: 30,
    sort: "title",
    includeInactive: true,
  });

  const items = stock ? result.items.filter((p) => p.stock === stock) : result.items;
  const tree = getCatalogTree();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-black text-ink-900">Товары</h1>
        <Link href="/admin/products/new" className="btn btn-primary btn-sm">
          Добавить товар
        </Link>
      </div>

      <form method="get" action="/admin/products" className="card grid gap-3 p-4 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="q">Поиск по названию или артикулу</label>
          <input id="q" name="q" defaultValue={q} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="categoryId">Категория</label>
          <select id="categoryId" name="categoryId" defaultValue={categoryId} className="input">
            <option value="">Все</option>
            {tree.map((s) => (
              <optgroup key={s.id} label={s.title}>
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
          <label className="label" htmlFor="stock">Наличие</label>
          <select id="stock" name="stock" defaultValue={stock} className="input">
            <option value="">Любое</option>
            <option value="in">В наличии</option>
            <option value="low">Мало</option>
            <option value="out">Под заказ</option>
          </select>
        </div>
        <div className="sm:col-span-4 flex gap-2">
          <button type="submit" className="btn btn-primary btn-sm">Применить</button>
          <Link href="/admin/products" className="btn btn-ghost btn-sm">Сбросить</Link>
        </div>
      </form>

      <div className="card overflow-x-auto p-4">
        <div className="mb-3 text-sm text-ink-500">
          Найдено {result.total} позиций · страница {result.page} из {result.pages}
        </div>
        <table className="table-basic min-w-[820px]">
          <thead>
            <tr>
              <th>Артикул</th>
              <th>Название</th>
              <th>Категория</th>
              <th>Упаковка</th>
              <th>Цена/шт</th>
              <th>Наличие</th>
              <th>Статус</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td className="font-mono text-xs">{p.sku}</td>
                <td>
                  <Link href={`/admin/products/${p.id}`} className="font-medium text-brand-700 hover:underline">
                    {p.title}
                  </Link>
                </td>
                <td className="text-ink-500">{getCategoryById(p.categoryId)?.title ?? "—"}</td>
                <td className="text-ink-500">{p.packQty} шт</td>
                <td className="font-semibold">{rub(p.price)}</td>
                <td className="text-ink-500">{STOCK_LABEL[p.stock]}</td>
                <td>{p.active ? "Активен" : <span className="text-rose-600">Скрыт</span>}</td>
                <td>
                  <Link href={`/product/${p.slug}`} className="text-xs text-ink-500 hover:text-brand-700">
                    Смотреть
                  </Link>
                </td>
              </tr>
            ))}
            {!items.length && (
              <tr>
                <td colSpan={8} className="text-ink-500">Ничего не найдено</td>
              </tr>
            )}
          </tbody>
        </table>
        <Pagination page={result.page} pages={result.pages} makeHref={(p) => pageHref("/admin/products", sp, p)} />
      </div>
    </div>
  );
}
