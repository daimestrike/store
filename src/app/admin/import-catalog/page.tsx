import { redirect } from "next/navigation";
import { CatalogImportForm } from "@/components/admin/CatalogImportForm";
import { canManageCatalog, currentStaff } from "@/lib/auth";
import { catalogStats } from "@/lib/import-catalog";

const DEFAULT_DIR = process.env.PRICELIST_DIR ?? "";

export default async function ImportCatalogPage() {
  if (!canManageCatalog(await currentStaff())) redirect("/admin");
  const stats = catalogStats();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-ink-900">Импорт каталога из Excel</h1>

      <div className="grid gap-3 sm:grid-cols-5">
        {[
          ["Товаров в каталоге", stats.products],
          ["Из них импортировано", stats.imported],
          ["С фотографиями", stats.withImages],
          ["Разделов", stats.sections],
          ["Подкатегорий", stats.subcategories],
        ].map(([label, value]) => (
          <div key={String(label)} className="card p-4">
            <div className="text-xs text-ink-500">{label}</div>
            <div className="text-lg font-black text-ink-900">{value}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <section className="card p-5">
          <CatalogImportForm defaultDir={DEFAULT_DIR} />
        </section>

        <aside className="card p-5 text-sm text-ink-500">
          <h2 className="text-sm font-bold text-ink-900">Как это работает</h2>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            <li>Раздел каталога берётся из строки «Категория: …» в начале листа.</li>
            <li>Подкатегория — строка-разделитель без кода и цены.</li>
            <li>Колонки: код, название, цена; фото привязано к строке товара.</li>
            <li>Цена из файла считается закупочной, в каталог идёт цена с наценкой.</li>
            <li>Ступени по объёму создаются автоматически: −3% от 5, −6% от 10, −10% от 25 упаковок.</li>
            <li>Штук в упаковке и размер вытягиваются из названия: «(180шт/кор)», «/255*190*70/».</li>
            <li>Повторный импорт обновляет позиции по коду поставщика, а не дублирует их.</li>
            <li>Фото сохраняются в <code>public/products</code>.</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
