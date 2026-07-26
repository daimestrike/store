import { redirect } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { canManageCatalog, currentStaff } from "@/lib/auth";
import { getCatalogTree } from "@/lib/repo";

export default async function NewProductPage() {
  if (!canManageCatalog(await currentStaff())) redirect("/admin");
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-ink-900">Новый товар</h1>
      <ProductForm tree={getCatalogTree()} />
    </div>
  );
}
