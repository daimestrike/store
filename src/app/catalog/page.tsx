import type { Metadata } from "next";
import Link from "next/link";
import { ProductThumb } from "@/components/ProductThumb";
import { Breadcrumbs } from "@/components/ui";
import { getCatalogTree } from "@/lib/repo";

export const metadata: Metadata = {
  title: "Каталог упаковки и хозтоваров оптом",
  description:
    "Разделы каталога с ценами от поставщика: цена за штуку, продажа упаковками, ступенчатые скидки по объёму.",
  alternates: { canonical: "/catalog" },
};

export default function CatalogPage() {
  const sections = getCatalogTree();

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ label: "Каталог" }]} />
      <h1 className="text-2xl font-black text-ink-900 sm:text-3xl">Каталог</h1>
      <p className="mt-2 max-w-3xl text-sm text-ink-500">
        Двухуровневая структура: раздел → подкатегория. Все позиции продаются упаковками, цена указана за штуку и
        снижается при увеличении объёма заказа.
      </p>

      <div className="mt-6 space-y-4">
        {sections.map((s) => (
          <section key={s.id} className="card p-4">
            <div className="flex items-start gap-4">
              <ProductThumb seed={s.slug} icon={s.icon} ratio="aspect-square" className="hidden h-20 w-20 shrink-0 sm:block" />
              <div className="min-w-0 flex-1">
                <Link href={`/catalog/${s.slug}`} className="text-base font-bold text-ink-900 hover:text-brand-700">
                  {s.title}
                </Link>
                <p className="mt-1 text-sm text-ink-500">{s.description}</p>
                <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                  {s.children.map((c) => (
                    <li key={c.id}>
                      <Link href={`/catalog/${s.slug}/${c.slug}`} className="text-sm text-ink-500 hover:text-brand-700">
                        {c.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
