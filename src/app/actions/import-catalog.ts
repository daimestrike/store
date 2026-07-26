"use server";

import fs from "node:fs";
import { revalidatePath } from "next/cache";
import { canManageCatalog, currentStaff } from "@/lib/auth";
import { applyImport, parseWorkbookFile, readDirectory, type ImportReport } from "@/lib/import-catalog";

export interface CatalogImportState {
  error?: string;
  report?: ImportReport;
  dryRun?: boolean;
  markupPercent?: number;
}

/** Импорт прайсов: из папки на сервере или из загруженных файлов. */
export async function importCatalog(
  _prev: CatalogImportState,
  formData: FormData,
): Promise<CatalogImportState> {
  const staff = await currentStaff();
  if (!canManageCatalog(staff)) return { error: "Недостаточно прав" };

  const markupPercent = Number(formData.get("markupPercent") ?? 40);
  if (!Number.isFinite(markupPercent) || markupPercent < 0 || markupPercent > 500) {
    return { error: "Наценка должна быть числом от 0 до 500" };
  }
  const dryRun = formData.get("mode") !== "apply";
  const replaceCatalog = formData.get("replaceCatalog") === "on";
  const dir = String(formData.get("dir") ?? "").trim();

  const sources: Array<{ name: string; buffer: Buffer }> = [];

  const uploads = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  for (const file of uploads) {
    sources.push({ name: file.name, buffer: Buffer.from(await file.arrayBuffer()) });
  }

  if (!sources.length && dir) {
    if (!fs.existsSync(dir)) return { error: `Папка не найдена: ${dir}` };
    try {
      sources.push(...readDirectory(dir));
    } catch (e) {
      return { error: `Не удалось прочитать папку: ${String(e)}` };
    }
  }

  if (!sources.length) return { error: "Укажите папку с прайсами или загрузите файлы .xlsx" };

  const parsed = [];
  const errors: string[] = [];
  for (const source of sources) {
    try {
      parsed.push(parseWorkbookFile(source.name, source.buffer));
    } catch (e) {
      errors.push(`${source.name}: ${String(e)}`);
    }
  }

  if (!parsed.length) return { error: `Ни один файл не разобран. ${errors.join("; ")}` };

  const report = applyImport(parsed, { markupPercent, replaceCatalog, dryRun });
  report.errors.push(...errors);

  if (!dryRun) revalidatePath("/", "layout");

  return { report, dryRun, markupPercent };
}
