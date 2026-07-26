import { ProductCard } from "./ProductCard";
import type { Customer, Product } from "@/lib/types";

export function ProductGrid({
  products,
  customer,
  back = "/",
  cols = "grid-cols-2 md:grid-cols-3 xl:grid-cols-4",
}: {
  products: Product[];
  customer: Customer | null;
  back?: string;
  cols?: string;
}) {
  const favorites = new Set(customer?.favorites ?? []);
  return (
    <div className={`grid gap-3 ${cols}`}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} customer={customer} isFavorite={favorites.has(p.id)} back={back} />
      ))}
    </div>
  );
}
