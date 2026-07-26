import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/CatalogView";
import { Breadcrumbs } from "@/components/ui";
import type { SearchParams } from "@/lib/query-params";
import { getBusinessTypes } from "@/lib/repo";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const type = getBusinessTypes().find((t) => t.slug === slug);
  if (!type) return { title: "Не найдено" };
  return {
    title: `Упаковка и хозтовары для «${type.title}» оптом`,
    description: type.description,
    alternates: { canonical: `/business/${slug}` },
  };
}

export default async function BusinessTypePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const type = getBusinessTypes().find((t) => t.slug === slug);
  if (!type) notFound();

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ href: "/business", label: "Подбор по типу бизнеса" }, { label: type.title }]} />
      <h1 className="text-2xl font-black text-ink-900 sm:text-3xl">{type.title}</h1>
      <p className="mt-2 max-w-3xl text-sm text-ink-500">{type.description}</p>

      <div className="mt-6">
        <CatalogView basePath={`/business/${slug}`} searchParams={sp} businessType={slug} />
      </div>
    </div>
  );
}
