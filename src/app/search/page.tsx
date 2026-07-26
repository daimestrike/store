import type { Metadata } from "next";
import { CatalogView } from "@/components/CatalogView";
import { Breadcrumbs } from "@/components/ui";
import { parseFilters, type SearchParams } from "@/lib/query-params";

export const metadata: Metadata = {
  title: "Поиск по каталогу",
  robots: { index: false },
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { search } = parseFilters(sp);

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ label: "Поиск" }]} />
      <h1 className="text-2xl font-black text-ink-900">
        Поиск{search ? `: «${search}»` : ""}
      </h1>
      <p className="mt-2 text-sm text-ink-500">Поиск работает по названию, артикулу, бренду и размеру.</p>

      <div className="mt-6">
        <CatalogView basePath="/search" searchParams={sp} search={search} />
      </div>
    </div>
  );
}
