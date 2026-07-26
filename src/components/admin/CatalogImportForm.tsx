"use client";

import { useActionState } from "react";
import { importCatalog, type CatalogImportState } from "@/app/actions/import-catalog";
import { Alert } from "../ui";

const initial: CatalogImportState = {};

export function CatalogImportForm({ defaultDir }: { defaultDir: string }) {
  const [state, action, pending] = useActionState(importCatalog, initial);
  const report = state.report;

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="dir">Папка с прайсами на сервере</label>
          <input id="dir" name="dir" defaultValue={defaultDir} className="input font-mono text-xs" />
        </div>
        <div>
          <label className="label" htmlFor="markupPercent">Наценка к закупке, %</label>
          <input
            id="markupPercent"
            name="markupPercent"
            type="number"
            step="1"
            min={0}
            max={500}
            defaultValue={40}
            className="input"
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="files">…или загрузить файлы .xlsx</label>
        <input id="files" name="files" type="file" accept=".xlsx" multiple className="input" />
        <p className="mt-1 text-xs text-ink-500">
          Загрузка ограничена 25 МБ на запрос — большие прайсы удобнее импортировать из папки.
        </p>
      </div>

      <label className="flex items-center gap-2 text-sm text-ink-700">
        <input type="checkbox" name="replaceCatalog" className="h-4 w-4 accent-[#0f5fbd]" />
        Очистить текущий каталог перед импортом (удалит демо-товары и категории)
      </label>

      <div className="flex flex-wrap gap-2">
        {/* Режим передаём через submitter — надёжнее, чем состояние: значение уходит вместе с формой. */}
        <button type="submit" name="mode" value="preview" disabled={pending} className="btn btn-ghost disabled:opacity-60">
          {pending ? "Обрабатываем…" : "Предпросмотр"}
        </button>
        <button type="submit" name="mode" value="apply" disabled={pending} className="btn btn-primary disabled:opacity-60">
          {pending ? "Обрабатываем…" : "Импортировать в каталог"}
        </button>
      </div>

      {state.error && <Alert kind="error">{state.error}</Alert>}

      {report && (
        <div className="space-y-3">
          <Alert kind={state.dryRun ? "info" : "success"}>
            {state.dryRun ? (
              <>
                Предпросмотр: найдено <b>{report.totalItems}</b> позиций в {report.files.length} файлах. Наценка{" "}
                <b>{state.markupPercent}%</b>. Данные не записаны.
              </>
            ) : (
              <>
                Импорт завершён: создано <b>{report.created}</b>, обновлено <b>{report.updated}</b>, категорий создано{" "}
                <b>{report.categories}</b>, сохранено фото <b>{report.images}</b>.
              </>
            )}
          </Alert>

          <div className="overflow-x-auto">
            <table className="table-basic min-w-[560px]">
              <thead>
                <tr>
                  <th>Файл</th>
                  <th>Категория</th>
                  <th>Подкатегорий</th>
                  <th>Позиций</th>
                  <th>Пропущено строк</th>
                </tr>
              </thead>
              <tbody>
                {report.files.map((f) => (
                  <tr key={f.file}>
                    <td className="font-mono text-xs">{f.file}</td>
                    <td>{f.category || <span className="text-rose-600">не определена</span>}</td>
                    <td>{f.subcategories}</td>
                    <td className="font-semibold">{f.items}</td>
                    <td className="text-ink-500">{f.skipped}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {report.errors.length > 0 && (
            <Alert kind="warn">
              <div className="font-semibold">Замечания ({report.errors.length}):</div>
              <ul className="mt-1 list-disc pl-4">
                {report.errors.slice(0, 8).map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </Alert>
          )}
        </div>
      )}
    </form>
  );
}
