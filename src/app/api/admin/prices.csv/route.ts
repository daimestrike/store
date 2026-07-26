import { canManageCatalog, currentStaff } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Экспорт прайса в CSV для сотрудников с правами на каталог. */
export async function GET() {
  if (!canManageCatalog(await currentStaff())) {
    return new Response("Доступ запрещён", { status: 403 });
  }

  const db = getDb();
  const rows = ["sku;title;price;stock;packQty;category"];
  for (const p of db.products) {
    const category = db.categories.find((c) => c.id === p.categoryId)?.title ?? "";
    rows.push([p.sku, p.title.replace(/;/g, ","), p.price, p.stock, p.packQty, category].join(";"));
  }

  // BOM — чтобы Excel корректно открыл кириллицу.
  return new Response(`﻿${rows.join("\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="price-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
