"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canManageCatalog, canManageOrders, currentStaff } from "@/lib/auth";
import { mutate, nextId } from "@/lib/db";
import { sendMail } from "@/lib/mail";
import { slugify, uniqueSlug } from "@/lib/translit";
import { getOrderById, getCustomerById } from "@/lib/repo";
import { ORDER_STATUS_LABEL } from "@/lib/format";
import type { Badge, OrderStatus, Product, StockStatus } from "@/lib/types";

async function requireCatalog() {
  const staff = await currentStaff();
  if (!canManageCatalog(staff)) redirect("/staff-login");
  return staff!;
}

async function requireOrders() {
  const staff = await currentStaff();
  if (!canManageOrders(staff)) redirect("/staff-login");
  return staff!;
}

function num(fd: FormData, key: string, fallback = 0): number {
  const n = Number(fd.get(key));
  return Number.isFinite(n) ? n : fallback;
}

/* ---------------------------------- товары --------------------------------- */

export async function saveProduct(formData: FormData) {
  await requireCatalog();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  const badges = (formData.getAll("badges") as string[]) as Badge[];
  const tiers = [5, 10, 25]
    .map((minPacks) => ({ minPacks, price: num(formData, `tier${minPacks}`) }))
    .filter((t) => t.price > 0);

  mutate((db) => {
    const patch = {
      title,
      sku: String(formData.get("sku") ?? "").trim(),
      description: String(formData.get("description") ?? ""),
      categoryId: String(formData.get("categoryId") ?? ""),
      packUnit: String(formData.get("packUnit") ?? "коробка"),
      packQty: Math.max(1, num(formData, "packQty", 1)),
      price: num(formData, "price"),
      minPacks: Math.max(1, num(formData, "minPacks", 1)),
      size: String(formData.get("size") ?? ""),
      material: String(formData.get("material") ?? ""),
      color: String(formData.get("color") ?? ""),
      brand: String(formData.get("brand") ?? ""),
      stock: (String(formData.get("stock") ?? "in") as StockStatus) || "in",
      badges,
      tiers,
      active: formData.get("active") === "on",
    };

    if (id) {
      const p = db.products.find((x) => x.id === id);
      if (p) Object.assign(p, patch);
    } else {
      const taken = new Set(db.products.map((p) => p.slug));
      const product: Product = {
        id: nextId("p"),
        slug: uniqueSlug(slugify(title), taken),
        businessTypes: [],
        images: [],
        popularity: 50,
        createdAt: new Date().toISOString(),
        ...patch,
      };
      db.products.push(product);
    }
  });

  revalidatePath("/", "layout");
  redirect("/admin/products");
}

export async function deleteProduct(formData: FormData) {
  await requireCatalog();
  const id = String(formData.get("id") ?? "");
  mutate((db) => {
    const i = db.products.findIndex((p) => p.id === id);
    if (i >= 0) db.products.splice(i, 1);
  });
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

/* --------------------------------- прайсы ---------------------------------- */

export async function savePriceRule(formData: FormData) {
  await requireCatalog();
  const kind = String(formData.get("kind") ?? "promo") as "promo" | "personal" | "group";
  const price = num(formData, "price");
  const discount = num(formData, "discountPercent");

  mutate((db) => {
    db.priceRules.push({
      id: nextId("pr"),
      kind,
      productId: String(formData.get("productId") ?? "") || null,
      categoryId: String(formData.get("categoryId") ?? "") || null,
      customerId: String(formData.get("customerId") ?? "") || null,
      groupId: String(formData.get("groupId") ?? "") || null,
      price: price > 0 ? price : null,
      discountPercent: discount > 0 ? discount : null,
      dateFrom: String(formData.get("dateFrom") ?? "") || null,
      dateTo: String(formData.get("dateTo") ?? "") || null,
      comment: String(formData.get("comment") ?? "").trim(),
      active: true,
    });
  });
  revalidatePath("/", "layout");
}

export async function togglePriceRule(formData: FormData) {
  await requireCatalog();
  const id = String(formData.get("id") ?? "");
  mutate((db) => {
    const r = db.priceRules.find((x) => x.id === id);
    if (r) r.active = !r.active;
  });
  revalidatePath("/admin/prices");
}

export async function deletePriceRule(formData: FormData) {
  await requireCatalog();
  const id = String(formData.get("id") ?? "");
  mutate((db) => {
    const i = db.priceRules.findIndex((x) => x.id === id);
    if (i >= 0) db.priceRules.splice(i, 1);
  });
  revalidatePath("/admin/prices");
}

/* --------------------------------- заказы ---------------------------------- */

export async function updateOrderStatus(formData: FormData) {
  const staff = await requireOrders();
  const orderId = String(formData.get("orderId") ?? "");
  const status = String(formData.get("status") ?? "") as OrderStatus;
  const comment = String(formData.get("comment") ?? "").trim();
  const order = getOrderById(orderId);
  if (!order) return;

  mutate((db) => {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return;
    o.status = status;
    o.managerId = staff.id;
    if (comment) o.managerComment = comment;
    o.history.push({
      at: new Date().toISOString(),
      status,
      author: staff.name,
      comment: comment || `Статус изменён на «${ORDER_STATUS_LABEL[status]}»`,
    });
  });

  const customer = getCustomerById(order.customerId);
  if (customer) {
    sendMail(
      customer.email,
      `Заявка ${order.number}: ${ORDER_STATUS_LABEL[status]}`,
      `Статус вашей заявки ${order.number} изменён на «${ORDER_STATUS_LABEL[status]}».${comment ? `\n\nКомментарий менеджера: ${comment}` : ""}`,
    );
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/account/orders");
}

/* --------------------------------- клиенты --------------------------------- */

export async function updateCustomer(formData: FormData) {
  await requireOrders();
  const id = String(formData.get("customerId") ?? "");
  mutate((db) => {
    const c = db.customers.find((x) => x.id === id);
    if (!c) return;
    c.groupId = String(formData.get("groupId") ?? "") || null;
    c.status = formData.get("blocked") === "on" ? "blocked" : "active";
    c.managerNote = String(formData.get("managerNote") ?? "").trim();
  });
  revalidatePath("/admin/customers");
}

/* -------------------------------- настройки -------------------------------- */

export async function saveSettings(formData: FormData) {
  const staff = await currentStaff();
  if (!staff || staff.role !== "admin") redirect("/admin");

  mutate((db) => {
    const s = db.settings;
    s.shopName = String(formData.get("shopName") ?? s.shopName).trim() || s.shopName;
    s.phone = String(formData.get("phone") ?? "").trim();
    s.email = String(formData.get("email") ?? "").trim();
    s.managerEmail = String(formData.get("managerEmail") ?? s.managerEmail).trim() || s.managerEmail;
    s.address = String(formData.get("address") ?? "").trim();
    s.workHours = String(formData.get("workHours") ?? "").trim();

    for (const zone of s.deliveryZones) {
      zone.title = String(formData.get(`title-${zone.code}`) ?? zone.title).trim() || zone.title;
      zone.freeFrom = Math.max(0, num(formData, `freeFrom-${zone.code}`, zone.freeFrom));
      zone.cost = Math.max(0, num(formData, `cost-${zone.code}`, zone.cost));
      zone.note = String(formData.get(`note-${zone.code}`) ?? "").trim();
    }
  });

  revalidatePath("/", "layout");
}

/* --------------------------------- контент --------------------------------- */

export async function saveContent(formData: FormData) {
  await requireCatalog();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  mutate((db) => {
    const patch = {
      title,
      slug: String(formData.get("slug") ?? "").trim() || slugify(title),
      type: (String(formData.get("type") ?? "page") as "page" | "news") || "page",
      excerpt: String(formData.get("excerpt") ?? "").trim(),
      body: String(formData.get("body") ?? ""),
      published: formData.get("published") === "on",
    };
    if (id) {
      const c = db.content.find((x) => x.id === id);
      if (c) Object.assign(c, patch);
    } else {
      db.content.push({ id: nextId("ct"), publishedAt: new Date().toISOString(), ...patch });
    }
  });
  revalidatePath("/", "layout");
  redirect("/admin/content");
}

export async function deleteContent(formData: FormData) {
  await requireCatalog();
  const id = String(formData.get("id") ?? "");
  mutate((db) => {
    const i = db.content.findIndex((x) => x.id === id);
    if (i >= 0) db.content.splice(i, 1);
  });
  revalidatePath("/", "layout");
  redirect("/admin/content");
}

/* ------------------------------ импорт прайса ------------------------------ */

export interface ImportState {
  message?: string;
  error?: string;
}

/** Импорт прайса CSV: sku;price;stock;packQty (разделитель ; или ,). */
export async function importPrices(_prev: ImportState, formData: FormData): Promise<ImportState> {
  await requireCatalog();
  const raw = String(formData.get("csv") ?? "").trim();
  if (!raw) return { error: "Вставьте CSV или загрузите файл" };

  let updated = 0;
  let skipped = 0;
  mutate((db) => {
    const bySku = new Map(db.products.map((p) => [p.sku.toLowerCase(), p]));
    for (const line of raw.split(/\r?\n/)) {
      if (!line.trim()) continue;
      // Разделитель определяем построчно: запятая может быть десятичным знаком в цене.
      const delimiter = line.includes(";") ? ";" : line.includes("\t") ? "\t" : ",";
      const cells = line.split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ""));
      if (cells.length < 2) continue;
      if (/^(sku|артикул|код)$/i.test(cells[0])) continue; // строка заголовка
      const product = bySku.get(cells[0].toLowerCase());
      if (!product) {
        skipped += 1;
        continue;
      }
      const price = Number(cells[1].replace(",", "."));
      if (Number.isFinite(price) && price > 0) product.price = price;
      if (cells[2] && ["in", "low", "out"].includes(cells[2])) product.stock = cells[2] as StockStatus;
      if (cells[3] && Number(cells[3]) > 0) product.packQty = Number(cells[3]);
      updated += 1;
    }
  });

  revalidatePath("/", "layout");
  return { message: `Обновлено позиций: ${updated}. Не найдено артикулов: ${skipped}.` };
}

