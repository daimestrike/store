import Link from "next/link";
import { redirect } from "next/navigation";
import { canManageCatalog, currentStaff } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatDate } from "@/lib/format";

export default async function AdminContentPage() {
  if (!canManageCatalog(await currentStaff())) redirect("/admin");
  const content = [...getDb().content].sort((a, b) => a.type.localeCompare(b.type) || a.title.localeCompare(b.title, "ru"));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-black text-ink-900">Контент</h1>
        <Link href="/admin/content/new" className="btn btn-primary btn-sm">Добавить материал</Link>
      </div>

      <div className="card overflow-x-auto p-4">
        <table className="table-basic min-w-[640px]">
          <thead>
            <tr>
              <th>Заголовок</th>
              <th>Тип</th>
              <th>Адрес</th>
              <th>Дата</th>
              <th>Публикация</th>
            </tr>
          </thead>
          <tbody>
            {content.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link href={`/admin/content/${c.id}`} className="font-medium text-brand-700 hover:underline">
                    {c.title}
                  </Link>
                  <div className="text-xs text-ink-500">{c.excerpt}</div>
                </td>
                <td>{c.type === "news" ? "Новость" : "Страница"}</td>
                <td className="font-mono text-xs text-ink-500">
                  /{c.type === "news" ? "news" : "pages"}/{c.slug}
                </td>
                <td className="text-ink-500">{formatDate(c.publishedAt)}</td>
                <td>{c.published ? "Опубликовано" : <span className="text-ink-500">Черновик</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
