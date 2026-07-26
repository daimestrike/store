import { redirect } from "next/navigation";
import { ContentForm } from "@/components/admin/ContentForm";
import { canManageCatalog, currentStaff } from "@/lib/auth";

export default async function NewContentPage() {
  if (!canManageCatalog(await currentStaff())) redirect("/admin");
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-ink-900">Новый материал</h1>
      <ContentForm />
    </div>
  );
}
