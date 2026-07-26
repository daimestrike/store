import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid } from "@/components/ProductGrid";
import { EmptyState } from "@/components/ui";
import { currentCustomer } from "@/lib/auth";
import { getProductsByIds } from "@/lib/repo";

export const metadata: Metadata = { title: "Избранное", robots: { index: false } };

export default async function FavoritesPage() {
  const customer = (await currentCustomer())!;
  const products = getProductsByIds(customer.favorites);

  if (!products.length) {
    return (
      <EmptyState title="В избранном пусто" description="Добавляйте ходовые позиции — их удобно повторно заказывать.">
        <Link href="/catalog" className="btn btn-primary">В каталог</Link>
      </EmptyState>
    );
  }

  return (
    <div>
      <h1 className="mb-3 text-base font-bold text-ink-900">Избранное</h1>
      <ProductGrid products={products} customer={customer} back="/account/favorites" cols="grid-cols-2 xl:grid-cols-3" />
    </div>
  );
}
