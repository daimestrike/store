import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/CatalogView";
import { Breadcrumbs } from "@/components/ui";
import type { SearchParams } from "@/lib/query-params";
import { getCategoryBySlug } from "@/lib/repo";

interface Props {
  params: Promise<{ section: string; subcategory: string }>;
  searchParams: Promise<SearchParams>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section, subcategory } = await params;
  const cat = getCategoryBySlug(subcategory);
  if (!cat) return { title: "Подкатегория не найдена" };
  return {
    title: cat.seoTitle ?? cat.title,
    description: cat.seoDescription ?? cat.description,
    alternates: { canonical: `/catalog/${section}/${cat.slug}` },
  };
}

export default async function SubcategoryPage({ params, searchParams }: Props) {
  const { section, subcategory } = await params;
  const sp = await searchParams;
  const parent = getCategoryBySlug(section);
  const cat = getCategoryBySlug(subcategory);
  if (!parent || !cat || cat.parentId !== parent.id) notFound();

  const basePath = `/catalog/${parent.slug}/${cat.slug}`;

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs
        items={[
          { href: "/catalog", label: "Каталог" },
          { href: `/catalog/${parent.slug}`, label: parent.title },
          { label: cat.title },
        ]}
      />
      <h1 className="text-2xl font-black text-ink-900 sm:text-3xl">{cat.title}</h1>
      <p className="mt-2 max-w-3xl text-sm text-ink-500">{cat.description}</p>

      <div className="mt-6">
        <CatalogView basePath={basePath} searchParams={sp} categoryIds={[cat.id]} />
      </div>
    </div>
  );
}
