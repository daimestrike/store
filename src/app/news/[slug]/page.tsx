import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { getContentBySlug } from "@/lib/repo";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = getContentBySlug(slug);
  if (!item) return { title: "Новость не найдена" };
  return { title: item.title, description: item.excerpt, alternates: { canonical: `/news/${item.slug}` } };
}

export default async function NewsItemPage({ params }: Props) {
  const { slug } = await params;
  const item = getContentBySlug(slug);
  if (!item || item.type !== "news" || !item.published) notFound();

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ href: "/news", label: "Новости" }, { label: item.title }]} />
      <article className="card mx-auto max-w-3xl p-6 sm:p-8">
        <div className="text-xs text-ink-500">{formatDate(item.publishedAt)}</div>
        <h1 className="mt-1 text-2xl font-black text-ink-900 sm:text-3xl">{item.title}</h1>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink-700">
          {item.body.split("\n\n").map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </article>
    </div>
  );
}
