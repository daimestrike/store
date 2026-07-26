import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { canManageCatalog, currentStaff } from "@/lib/auth";
import { getCatalogTree, getProductById } from "@/lib/repo";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  if (!canManageCatalog(await currentStaff())) redirect("/admin");
  const { id } = await params;
  const product = getProductById(id);
  if (!product) notFound();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-black text-ink-900">{product.title}</h1>
        <Link href={`/product/${product.slug}`} className="btn btn-ghost btn-sm">
          Открыть на витрине
        </Link>
      </div>
      <ProductForm product={product} tree={getCatalogTree()} />
    </div>
  );
}
