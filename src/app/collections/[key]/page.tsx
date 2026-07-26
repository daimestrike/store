import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/ProductGrid";
import { Breadcrumbs } from "@/components/ui";
import { currentCustomer } from "@/lib/auth";
import { COLLECTIONS, collectionProducts, type CollectionKey } from "@/lib/repo";

interface Props {
  params: Promise<{ key: string }>;
}

const KEYS: CollectionKey[] = ["popular", "new", "promo", "special"];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params;
  const meta = COLLECTIONS[key as CollectionKey];
  if (!meta) return { title: "Подборка не найдена" };
  return {
    title: `${meta.title} — опт`,
    description: meta.description,
    alternates: { canonical: `/collections/${key}` },
  };
}

export default async function CollectionPage({ params }: Props) {
  const { key } = await params;
  if (!KEYS.includes(key as CollectionKey)) notFound();
  const meta = COLLECTIONS[key as CollectionKey];
  const customer = await currentCustomer();
  const products = collectionProducts(key as CollectionKey, 48);

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ href: "/catalog", label: "Каталог" }, { label: meta.title }]} />
      <h1 className="text-2xl font-black text-ink-900 sm:text-3xl">{meta.title}</h1>
      <p className="mt-2 max-w-3xl text-sm text-ink-500">{meta.description}</p>

      <div className="mt-6">
        {products.length ? (
          <ProductGrid products={products} customer={customer} back={`/collections/${key}`} />
        ) : (
          <div className="card p-8 text-center text-sm text-ink-500">В подборке пока нет товаров.</div>
        )}
      </div>
    </div>
  );
}
