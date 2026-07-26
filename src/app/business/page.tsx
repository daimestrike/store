import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui";
import { getBusinessTypes } from "@/lib/repo";

export const metadata: Metadata = {
  title: "Подбор товаров по типу бизнеса",
  description:
    "Готовые подборки упаковки и хозтоваров для кафе, магазинов, пекарен, доставки, производства, клининга, отелей и офисов.",
  alternates: { canonical: "/business" },
};

export default function BusinessPage() {
  const types = getBusinessTypes();

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ label: "Подбор по типу бизнеса" }]} />
      <h1 className="text-2xl font-black text-ink-900 sm:text-3xl">Подбор товаров по типу бизнеса</h1>
      <p className="mt-2 max-w-3xl text-sm text-ink-500">
        Выберите профиль — покажем позиции, которые чаще всего закупают такие же компании.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {types.map((t) => (
          <Link key={t.slug} href={`/business/${t.slug}`} className="card p-5 hover:border-brand-300">
            <div className="text-base font-bold text-ink-900">{t.title}</div>
            <p className="mt-1 text-sm text-ink-500">{t.description}</p>
            <span className="mt-3 inline-block text-sm font-semibold text-brand-700">Смотреть товары →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
