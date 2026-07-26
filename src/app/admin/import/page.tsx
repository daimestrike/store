import { redirect } from "next/navigation";
import { ImportForm } from "@/components/admin/ImportForm";
import { canManageCatalog, currentStaff } from "@/lib/auth";

export default async function AdminImportPage() {
  if (!canManageCatalog(await currentStaff())) redirect("/admin");

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-ink-900">Импорт и экспорт прайса</h1>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <section className="card p-5">
          <h2 className="text-sm font-bold text-ink-900">Импорт цен и остатков</h2>
          <p className="mt-1 text-sm text-ink-500">
            Формат строки: <code>артикул;цена;наличие;штук в упаковке</code>. Разделитель — <code>;</code>,{" "}
            <code>,</code> или табуляция. Обязательны первые два поля. Наличие: <code>in</code>, <code>low</code>,{" "}
            <code>out</code>. Позиции сопоставляются по артикулу, ненайденные пропускаются.
          </p>
          <div className="mt-4">
            <ImportForm />
          </div>
        </section>

        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="text-sm font-bold text-ink-900">Экспорт</h2>
            <p className="mt-1 text-sm text-ink-500">
              Выгрузка всего каталога в CSV: артикул, название, цена, наличие, упаковка, категория.
            </p>
            <a href="/api/admin/prices.csv" className="btn btn-primary btn-sm mt-3 w-full">
              Скачать прайс CSV
            </a>
          </section>

          <section className="card p-5 text-sm text-ink-500">
            <h2 className="text-sm font-bold text-ink-900">Дальше по плану</h2>
            <p className="mt-1">
              Обмен с 1С и загрузка XML-прайсов поставщиков подключаются на месте этого импорта — формат разбора
              изолирован в <code>importPrices</code>.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
