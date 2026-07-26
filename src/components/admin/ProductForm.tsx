import Link from "next/link";
import { deleteProduct, saveProduct } from "@/app/actions/admin";
import { BADGE_LABEL } from "@/lib/format";
import type { CategoryNode } from "@/lib/repo";
import type { Product } from "@/lib/types";

const BADGES = ["new", "promo", "best", "special"] as const;

export function ProductForm({ product, tree }: { product?: Product; tree: CategoryNode[] }) {
  const p = product;
  const tier = (minPacks: number) => p?.tiers.find((t) => t.minPacks === minPacks)?.price ?? "";

  return (
    <div className="space-y-4">
      <form action={saveProduct} className="card space-y-4 p-5">
        {p && <input type="hidden" name="id" value={p.id} />}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="title">Название *</label>
            <input id="title" name="title" required defaultValue={p?.title} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="sku">Артикул *</label>
            <input id="sku" name="sku" required defaultValue={p?.sku} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="categoryId">Категория *</label>
            <select id="categoryId" name="categoryId" required defaultValue={p?.categoryId} className="input">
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
        </div>

        <div>
          <label className="label" htmlFor="description">Описание</label>
          <textarea id="description" name="description" rows={4} defaultValue={p?.description} className="input" />
        </div>

        <div className="grid gap-3 border-t border-[#eef1f5] pt-4 sm:grid-cols-4">
          <div>
            <label className="label" htmlFor="packUnit">Единица отгрузки</label>
            <select id="packUnit" name="packUnit" defaultValue={p?.packUnit ?? "коробка"} className="input">
              <option value="коробка">коробка</option>
              <option value="упаковка">упаковка</option>
              <option value="мешок">мешок</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="packQty">Штук в упаковке *</label>
            <input id="packQty" name="packQty" type="number" min={1} required defaultValue={p?.packQty ?? 100} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="price">Цена за штуку, ₽ *</label>
            <input id="price" name="price" type="number" step="0.01" min={0} required defaultValue={p?.price ?? 0} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="minPacks">Мин. партия, упак.</label>
            <input id="minPacks" name="minPacks" type="number" min={1} defaultValue={p?.minPacks ?? 1} className="input" />
          </div>
        </div>

        <div className="grid gap-3 border-t border-[#eef1f5] pt-4 sm:grid-cols-4">
          <div>
            <label className="label" htmlFor="size">Размер / объём</label>
            <input id="size" name="size" defaultValue={p?.size} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="material">Материал</label>
            <input id="material" name="material" defaultValue={p?.material} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="color">Цвет</label>
            <input id="color" name="color" defaultValue={p?.color} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="brand">Бренд</label>
            <input id="brand" name="brand" defaultValue={p?.brand} className="input" />
          </div>
        </div>

        <div className="border-t border-[#eef1f5] pt-4">
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-500">Ступенчатые цены, ₽/шт</div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[5, 10, 25].map((n) => (
              <div key={n}>
                <label className="label" htmlFor={`tier${n}`}>от {n} упаковок</label>
                <input
                  id={`tier${n}`}
                  name={`tier${n}`}
                  type="number"
                  step="0.01"
                  min={0}
                  defaultValue={tier(n)}
                  placeholder="не задана"
                  className="input"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-3 border-t border-[#eef1f5] pt-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="stock">Наличие</label>
            <select id="stock" name="stock" defaultValue={p?.stock ?? "in"} className="input">
              <option value="in">В наличии</option>
              <option value="low">Мало на складе</option>
              <option value="out">Под заказ</option>
            </select>
          </div>
          <div>
            <div className="label">Бейджи</div>
            <div className="flex flex-wrap gap-3">
              {BADGES.map((b) => (
                <label key={b} className="flex items-center gap-1.5 text-sm text-ink-700">
                  <input
                    type="checkbox"
                    name="badges"
                    value={b}
                    defaultChecked={p?.badges.includes(b)}
                    className="h-4 w-4 accent-[#0f5fbd]"
                  />
                  {BADGE_LABEL[b]}
                </label>
              ))}
            </div>
          </div>
        </div>

        <label className="flex items-center gap-2 border-t border-[#eef1f5] pt-4 text-sm text-ink-700">
          <input type="checkbox" name="active" defaultChecked={p?.active ?? true} className="h-4 w-4 accent-[#0f5fbd]" />
          Показывать в каталоге
        </label>

        <div className="flex flex-wrap gap-2 border-t border-[#eef1f5] pt-4">
          <button type="submit" className="btn btn-primary">Сохранить</button>
          <Link href="/admin/products" className="btn btn-ghost">Отмена</Link>
        </div>
      </form>

      {p && (
        <form action={deleteProduct} className="card p-4">
          <input type="hidden" name="id" value={p.id} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-ink-500">
              Удаление товара необратимо. Чтобы временно убрать позицию — снимите «Показывать в каталоге».
            </span>
            <button type="submit" className="btn btn-ghost btn-sm text-rose-600">Удалить товар</button>
          </div>
        </form>
      )}
    </div>
  );
}
