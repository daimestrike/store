import { notFound, redirect } from "next/navigation";
import { ContentForm } from "@/components/admin/ContentForm";
import { canManageCatalog, currentStaff } from "@/lib/auth";
import { getDb } from "@/lib/db";

export default async function EditContentPage({ params }: { params: Promise<{ id: string }> }) {
  if (!canManageCatalog(await currentStaff())) redirect("/admin");
  const { id } = await params;
  const item = getDb().content.find((c) => c.id === id);
  if (!item) notFound();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-ink-900">{item.title}</h1>
      <ContentForm item={item} />
    </div>
  );
}
