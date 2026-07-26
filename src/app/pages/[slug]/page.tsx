import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/ui";
import { getContentBySlug } from "@/lib/repo";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getContentBySlug(slug);
  if (!page) return { title: "Страница не найдена" };
  return {
    title: page.title,
    description: page.excerpt,
    alternates: { canonical: `/pages/${page.slug}` },
  };
}

export default async function StaticPage({ params }: Props) {
  const { slug } = await params;
  const page = getContentBySlug(slug);
  if (!page || page.type !== "page" || !page.published) notFound();

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ label: page.title }]} />
      <article className="card mx-auto max-w-3xl p-6 sm:p-8">
        <h1 className="text-2xl font-black text-ink-900 sm:text-3xl">{page.title}</h1>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink-700">
          {page.body.split("\n\n").map((p, i) => (
            <p key={i} className="whitespace-pre-line">
              {p}
            </p>
          ))}
        </div>
      </article>
    </div>
  );
}
