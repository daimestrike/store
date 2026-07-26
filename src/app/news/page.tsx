import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { getContent } from "@/lib/repo";

export const metadata: Metadata = {
  title: "Новости и статьи",
  description: "Новости склада, изменения цен и полезные материалы для оптовых покупателей.",
  alternates: { canonical: "/news" },
};

export default function NewsPage() {
  const news = getContent("news");

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ label: "Новости" }]} />
      <h1 className="text-2xl font-black text-ink-900 sm:text-3xl">Новости</h1>

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {news.map((n) => (
          <article key={n.id} className="card p-5">
            <div className="text-xs text-ink-500">{formatDate(n.publishedAt)}</div>
            <Link href={`/news/${n.slug}`} className="mt-1 block text-base font-bold text-ink-900 hover:text-brand-700">
              {n.title}
            </Link>
            <p className="mt-2 text-sm text-ink-500">{n.excerpt}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
