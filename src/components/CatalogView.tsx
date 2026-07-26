import { Filters } from "./Filters";
import { ProductGrid } from "./ProductGrid";
import { Pagination } from "./ui";
import { parseFilters, pageHref, type SearchParams } from "@/lib/query-params";
import { queryProducts } from "@/lib/repo";
import { currentCustomer } from "@/lib/auth";

/** Список товаров с фасетными фильтрами, сортировкой и пагинацией. */
export async function CatalogView({
  basePath,
  searchParams,
  categoryIds,
  businessType,
  search,
  perPage = 24,
}: {
  basePath: string;
  searchParams: SearchParams;
  categoryIds?: string[];
  businessType?: string;
  search?: string;
  perPage?: number;
}) {
  const { values, page } = parseFilters(searchParams);
  const customer = await currentCustomer();

  const result = queryProducts({
    categoryIds,
    businessType,
    search,
    materials: values.materials,
    colors: values.colors,
    brands: values.brands,
    badges: values.badges,
    inStock: values.inStock,
    priceMin: values.priceMin,
    priceMax: values.priceMax,
    sort: values.sort as never,
    page,
    perPage,
  });

  const hidden: Record<string, string> = {};
  if (search) hidden.q = search;

  return (
    <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
      <div className="lg:sticky lg:top-40 lg:self-start">
        <details className="lg:hidden" open={false}>
          <summary className="btn btn-ghost w-full cursor-pointer">Фильтры и сортировка</summary>
          <div className="mt-2">
            <Filters facets={result.facets} values={values} action={basePath} hidden={hidden} />
          </div>
        </details>
        <div className="hidden lg:block">
          <Filters facets={result.facets} values={values} action={basePath} hidden={hidden} />
        </div>
      </div>

      <div>
        <div className="mb-3 text-sm text-ink-500">
          Найдено <b className="text-ink-900">{result.total}</b> позиций · страница {result.page} из {result.pages}
        </div>
        {result.items.length ? (
          <ProductGrid products={result.items} customer={customer} back={basePath} />
        ) : (
          <div className="card p-8 text-center">
            <div className="font-bold text-ink-900">Ничего не найдено</div>
            <p className="mt-2 text-sm text-ink-500">Смягчите фильтры или уточните запрос.</p>
          </div>
        )}
        <Pagination page={result.page} pages={result.pages} makeHref={(p) => pageHref(basePath, searchParams, p)} />
      </div>
    </div>
  );
}
