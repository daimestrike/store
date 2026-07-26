import Link from "next/link";
import { deleteContent, saveContent } from "@/app/actions/admin";
import type { ContentPage } from "@/lib/types";

export function ContentForm({ item }: { item?: ContentPage }) {
  return (
    <div className="space-y-4">
      <form action={saveContent} className="card space-y-4 p-5">
        {item && <input type="hidden" name="id" value={item.id} />}

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="title">Заголовок *</label>
            <input id="title" name="title" required defaultValue={item?.title} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="type">Тип</label>
            <select id="type" name="type" defaultValue={item?.type ?? "page"} className="input">
              <option value="page">Страница</option>
              <option value="news">Новость</option>
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="label" htmlFor="slug">ЧПУ-адрес (латиницей, пусто — сгенерируем)</label>
            <input id="slug" name="slug" defaultValue={item?.slug} className="input" placeholder="dostavka" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="excerpt">Краткое описание (для списков и мета-тегов)</label>
          <input id="excerpt" name="excerpt" defaultValue={item?.excerpt} className="input" />
        </div>

        <div>
          <label className="label" htmlFor="body">Текст (абзацы разделяются пустой строкой)</label>
          <textarea id="body" name="body" rows={12} defaultValue={item?.body} className="input font-mono text-xs" />
        </div>

        <label className="flex items-center gap-2 text-sm text-ink-700">
          <input type="checkbox" name="published" defaultChecked={item?.published ?? true} className="h-4 w-4 accent-[#0f5fbd]" />
          Опубликовано
        </label>

        <div className="flex flex-wrap gap-2 border-t border-[#eef1f5] pt-4">
          <button type="submit" className="btn btn-primary">Сохранить</button>
          <Link href="/admin/content" className="btn btn-ghost">Отмена</Link>
          {item && (
            <Link href={`/${item.type === "news" ? "news" : "pages"}/${item.slug}`} className="btn btn-ghost">
              Открыть на витрине
            </Link>
          )}
        </div>
      </form>

      {item && (
        <form action={deleteContent} className="card flex flex-wrap items-center justify-between gap-2 p-4">
          <input type="hidden" name="id" value={item.id} />
          <span className="text-sm text-ink-500">Удаление материала необратимо.</span>
          <button type="submit" className="btn btn-ghost btn-sm text-rose-600">Удалить</button>
        </form>
      )}
    </div>
  );
}
