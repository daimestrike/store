import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/CatalogView";
import { Breadcrumbs } from "@/components/ui";
import type { SearchParams } from "@/lib/query-params";
import { categoryIdsWithin, getCategoryBySlug, getChildren } from "@/lib/repo";

interface Props {
  params: Promise<{ section: string }>;
  searchParams: Promise<SearchParams>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  const cat = getCategoryBySlug(section);
  if (!cat) return { title: "Раздел не найден" };
  return {
    title: cat.seoTitle ?? cat.title,
    description: cat.seoDescription ?? cat.description,
    alternates: { canonical: `/catalog/${cat.slug}` },
  };
}

export default async function SectionPage({ params, searchParams }: Props) {
  const { section } = await params;
  const sp = await searchParams;
  const cat = getCategoryBySlug(section);
  if (!cat || cat.parentId !== null) notFound();

  const children = getChildren(cat.id);
  const basePath = `/catalog/${cat.slug}`;

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ href: "/catalog", label: "Каталог" }, { label: cat.title }]} />
      <h1 className="text-2xl font-black text-ink-900 sm:text-3xl">{cat.title}</h1>
      <p className="mt-2 max-w-3xl text-sm text-ink-500">{cat.description}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {children.map((c) => (
          <Link
            key={c.id}
            href={`/catalog/${cat.slug}/${c.slug}`}
            className="rounded-full border border-[#e6eaf0] bg-white px-3 py-1.5 text-sm text-ink-700 hover:border-brand-400 hover:text-brand-700"
          >
            {c.title}
          </Link>
        ))}
      </div>

      <div className="mt-6">
        <CatalogView basePath={basePath} searchParams={sp} categoryIds={categoryIdsWithin(cat.id)} />
      </div>
    </div>
  );
}
