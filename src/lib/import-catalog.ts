import fs from "node:fs";
import path from "node:path";
import { getDb, mutate, nextId } from "./db";
import { slugify, uniqueSlug } from "./translit";
import { readWorkbook, type XlsxImage } from "./xlsx";
import type { Category, Product } from "./types";

/**
 * Импорт прайсов поставщика (.xlsx) в каталог.
 *
 * Ожидаемая структура листа:
 *   строка «Категория: X»       — раздел каталога
 *   строка «Цены указаны на ...» — дата прайса
 *   строка «Фото | Код | Название | Цена» — шапка
 *   строка с текстом в колонке A без кода и цены — подкатегория
 *   строка «код | | название | цена» — товар, картинка привязана к строке
 */

export const IMAGES_DIR = path.join(process.cwd(), "public", "products");

export interface ParsedItem {
  code: string;
  title: string;
  purchasePrice: number;
  subcategory: string;
  image: XlsxImage | null;
  packQty: number;
  packUnit: string;
  size: string;
}

export interface ParsedFile {
  file: string;
  category: string;
  priceDate: string;
  items: ParsedItem[];
  subcategories: string[];
  skipped: number;
}

/**
 * Штук в единице отгрузки из названия:
 * «(180шт/кор)», «(30шт.в кор.)», «(1000шт/кор.)», «(200шт)», «20 шт (12 уп)», «40л».
 */
function parsePack(title: string): { packQty: number; packUnit: string } {
  const inBox = title.match(/\((\d+)\s*шт[^)]*(?:кор|ящ)[^)]*\)/i);
  if (inBox) return { packQty: Number(inBox[1]), packUnit: "коробка" };

  const slash = title.match(/(\d+)\s*шт\s*[/\\]\s*кор/i);
  if (slash) return { packQty: Number(slash[1]), packUnit: "коробка" };

  const inPack = title.match(/\((\d+)\s*шт[^)]*(?:уп|пач)[^)]*\)/i);
  if (inPack) return { packQty: Number(inPack[1]), packUnit: "упаковка" };

  const plain = title.match(/\((\d+)\s*шт\.?\)/i);
  if (plain) return { packQty: Number(plain[1]), packUnit: "упаковка" };

  // «(1/10шт)» — набор из 10 штук.
  const ratio = title.match(/\(\s*\d+\s*\/\s*(\d+)\s*шт/i);
  if (ratio) return { packQty: Number(ratio[1]), packUnit: "упаковка" };

  // «... 20 шт (12 уп)» — 20 штук в упаковке. \b в JS не работает с кириллицей, проверяем вручную.
  const loose = title.match(/(\d+)\s*шт(?![а-яё])/i);
  if (loose) return { packQty: Number(loose[1]), packUnit: "упаковка" };

  // «Салфетки ... 40л» — листов в пачке.
  const sheets = title.match(/(?:^|[\s(])(\d{2,4})\s*л(?![а-яё])/i);
  if (sheets && Number(sheets[1]) > 1) return { packQty: Number(sheets[1]), packUnit: "упаковка" };

  return { packQty: 1, packUnit: "упаковка" };
}

/** Типы бизнеса по названию раздела и подкатегории — для страниц подбора. */
function businessTypesFor(section: string, sub: string): string[] {
  const t = `${section} ${sub}`.toLowerCase();
  const types = new Set<string>();
  const add = (...v: string[]) => v.forEach((x) => types.add(x));

  if (/посуд|стакан|ланч|контейнер|салфет|трубоч|прибор/.test(t)) add("cafe", "delivery", "event");
  if (/пакет|фасов|майк|пленк|плёнк|скотч|лент/.test(t)) add("shop", "factory", "delivery");
  if (/хим|уборк|перчат|мешк|губк|швабр|хоз/.test(t)) add("cleaning", "hotel", "office");
  if (/бумаж|полотен|туалет|гигиен|мыло/.test(t)) add("hotel", "office", "cafe");
  if (/подарочн|новогодн|сезон|бант|декор/.test(t)) add("shop", "event");
  if (/канцел|бумага|ручк|папк/.test(t)) add("office", "shop");
  if (/кулич|выпеч|конд|торт|пасх/.test(t)) add("bakery", "shop");
  if (/продукт|сахар|соль|специ/.test(t)) add("cafe", "hotel");
  if (/короб|гофр|картон|лоток/.test(t)) add("factory", "shop", "delivery");

  if (!types.size) add("shop", "cafe");
  return [...types];
}

/** «/255*190*70/», «140х40мм», «33х33» → строка размера. */
function parseSize(title: string): string {
  const slashed = title.match(/\/\s*([\d.,]+\s*[*хx]\s*[\d.,]+(?:\s*[*хx]\s*[\d.,]+)?)\s*\//i);
  if (slashed) return slashed[1].replace(/\s+/g, "").replace(/[*x]/gi, "×");
  const plain = title.match(/(\d+[\d.,]*\s*[хx*]\s*\d+[\d.,]*(?:\s*[хx*]\s*\d+[\d.,]*)?\s*(?:мм|см|м)?)/i);
  if (plain) return plain[1].replace(/\s+/g, "").replace(/[*x]/gi, "×");
  const volume = title.match(/(\d+[.,]?\d*\s*(?:мл|л|гр|г|кг))\b/i);
  return volume ? volume[1] : "";
}

/** Чистое название для витрины: без хвоста с количеством в коробке. */
function cleanTitle(raw: string): string {
  return raw
    .replace(/\s*\(\s*\d+\s*шт[^)]*\)\s*/gi, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function parseWorkbookFile(fileName: string, buffer: Buffer): ParsedFile {
  const { rows, imagesByRow } = readWorkbook(buffer);

  let category = "";
  let priceDate = "";
  let subcategory = "";
  const items: ParsedItem[] = [];
  const subcategories: string[] = [];
  let skipped = 0;

  for (const row of rows) {
    const a = (row.cells[0] ?? "").trim();
    const title = (row.cells[2] ?? "").trim();
    const priceRaw = (row.cells[3] ?? "").trim();

    if (!a && !title) continue;
    if (a.startsWith("Категория:")) {
      category = a.replace("Категория:", "").trim();
      continue;
    }
    if (a.startsWith("Цены указаны")) {
      priceDate = a.replace(/^Цены указаны( на)?/i, "").trim();
      continue;
    }
    if (a === "Фото" || title === "Название") continue;

    // Строка-разделитель подкатегории: текст без кода и цены.
    if (a && !title && !priceRaw) {
      subcategory = a;
      if (!subcategories.includes(a)) subcategories.push(a);
      continue;
    }

    if (!/^\d+$/.test(a) || !title) {
      skipped += 1;
      continue;
    }

    const purchasePrice = Number(priceRaw.replace(",", "."));
    if (!Number.isFinite(purchasePrice) || purchasePrice <= 0) {
      skipped += 1;
      continue;
    }

    const { packQty, packUnit } = parsePack(title);
    items.push({
      code: a,
      title: cleanTitle(title),
      purchasePrice,
      subcategory: subcategory || category,
      image: imagesByRow.get(row.rowNum) ?? null,
      packQty,
      packUnit,
      size: parseSize(title),
    });
  }

  return { file: fileName, category, priceDate, items, subcategories, skipped };
}

export interface ImportOptions {
  markupPercent: number;
  /** Удалить прежний каталог (демо-данные) перед импортом. */
  replaceCatalog: boolean;
  /** Только посчитать, ничего не записывать. */
  dryRun: boolean;
}

export interface ImportReport {
  files: Array<{ file: string; category: string; items: number; skipped: number; subcategories: number }>;
  created: number;
  updated: number;
  images: number;
  categories: number;
  totalItems: number;
  errors: string[];
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function saveImage(image: XlsxImage): string {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
  const safe = image.name.replace(/[^a-zA-Z0-9._-]/g, "");
  const target = path.join(IMAGES_DIR, safe);
  if (!fs.existsSync(target)) fs.writeFileSync(target, image.data);
  return `/products/${safe}`;
}

/** Импорт разобранных прайсов в каталог. */
export function applyImport(parsed: ParsedFile[], options: ImportOptions): ImportReport {
  const report: ImportReport = {
    files: parsed.map((p) => ({
      file: p.file,
      category: p.category,
      items: p.items.length,
      skipped: p.skipped,
      subcategories: p.subcategories.length,
    })),
    created: 0,
    updated: 0,
    images: 0,
    categories: 0,
    totalItems: parsed.reduce((s, p) => s + p.items.length, 0),
    errors: [],
  };

  if (options.dryRun) return report;

  mutate((db) => {
    if (options.replaceCatalog) {
      db.products = [];
      db.categories = [];
      db.priceRules = db.priceRules.filter((r) => r.kind === "group" && !r.productId && !r.categoryId);
      for (const cart of db.carts) cart.items = [];
    }

    const catSlugs = new Set(db.categories.map((c) => c.slug));
    const productSlugs = new Set(db.products.map((p) => p.slug));
    const bySupplierCode = new Map(db.products.filter((p) => p.supplierCode).map((p) => [p.supplierCode!, p]));

    const findOrCreateCategory = (title: string, parentId: string | null, icon: string, sort: number): Category => {
      const existing = db.categories.find((c) => c.title === title && c.parentId === parentId);
      if (existing) return existing;
      const category: Category = {
        id: nextId("cat"),
        slug: uniqueSlug(slugify(title), catSlugs),
        title,
        parentId,
        sort,
        icon,
        description: parentId
          ? `${title} оптом со склада. Продажа упаковками, ступенчатые цены по объёму.`
          : `${title} оптом от поставщика. Цена от 1 упаковки, доставка и самовывоз.`,
        seoTitle: `${title} оптом — цена от 1 упаковки`,
        seoDescription: `${title}: опт со склада, цена за штуку, доставка и самовывоз.`,
      };
      db.categories.push(category);
      report.categories += 1;
      return category;
    };

    const iconFor = (title: string): string => {
      const t = title.toLowerCase();
      if (t.includes("пакет")) return "bag";
      if (t.includes("бумажн")) return "coffee";
      if (t.includes("пластик")) return "cup";
      if (t.includes("ланч") || t.includes("лоток")) return "box";
      if (t.includes("плен") || t.includes("плён") || t.includes("скотч") || t.includes("лент")) return "tape";
      if (t.includes("хим")) return "chem";
      if (t.includes("хоз")) return "broom";
      if (t.includes("подарок") || t.includes("подарочн")) return "gift";
      if (t.includes("новогодн") || t.includes("сезон")) return "season";
      if (t.includes("канцел")) return "pen";
      if (t.includes("салфет") || t.includes("гигиен")) return "napkin";
      if (t.includes("картон") || t.includes("гофр")) return "carton";
      return "box";
    };

    let sectionSort = db.categories.filter((c) => c.parentId === null).length;

    for (const file of parsed) {
      if (!file.category) {
        report.errors.push(`${file.file}: не найдена строка «Категория:»`);
        continue;
      }
      sectionSort += 1;
      const section = findOrCreateCategory(file.category, null, iconFor(file.category), sectionSort);
      const subSort = new Map<string, number>();

      for (const item of file.items) {
        const subTitle = item.subcategory || file.category;
        subSort.set(subTitle, (subSort.get(subTitle) ?? 0) + 1);
        const positionInSub = subSort.get(subTitle)!;
        const sub = findOrCreateCategory(subTitle, section.id, section.icon, positionInSub);
        // В прайсах сверху идут ходовые позиции — используем это как исходную популярность.
        const popularity = Math.max(10, 100 - positionInSub);

        let images: string[] = [];
        if (item.image) {
          try {
            images = [saveImage(item.image)];
            report.images += 1;
          } catch (e) {
            report.errors.push(`${file.file}: не удалось сохранить фото для кода ${item.code} (${String(e)})`);
          }
        }

        const price = round2(item.purchasePrice * (1 + options.markupPercent / 100));
        const existing = bySupplierCode.get(item.code);

        if (existing) {
          existing.title = item.title;
          existing.categoryId = sub.id;
          existing.price = price;
          existing.purchasePrice = item.purchasePrice;
          existing.markupPercent = options.markupPercent;
          existing.packQty = item.packQty;
          existing.packUnit = item.packUnit;
          existing.size = item.size;
          existing.source = file.file;
          existing.businessTypes = businessTypesFor(file.category, subTitle);
          existing.popularity = popularity;
          if (images.length) existing.images = images;
          report.updated += 1;
          continue;
        }

        const product: Product = {
          id: nextId("p"),
          sku: item.code,
          supplierCode: item.code,
          slug: uniqueSlug(slugify(item.title) || `tovar-${item.code}`, productSlugs),
          title: item.title,
          description:
            `${item.title}. Оптовая позиция, поставляется ${item.packUnit === "коробка" ? "коробками" : "упаковками"}` +
            (item.packQty > 1 ? ` по ${item.packQty} шт` : "") +
            `. Минимальная партия — 1 ${item.packUnit}. Цена указана за штуку. ` +
            `Наличие и срок отгрузки уточняет менеджер при подтверждении заявки.`,
          categoryId: sub.id,
          packUnit: item.packUnit,
          packQty: item.packQty,
          price,
          purchasePrice: item.purchasePrice,
          markupPercent: options.markupPercent,
          source: file.file,
          images,
          minPacks: 1,
          size: item.size,
          material: "",
          color: "",
          brand: "",
          stock: "in",
          badges: [],
          businessTypes: businessTypesFor(file.category, subTitle),
          popularity,
          tiers: [
            { minPacks: 5, price: round2(price * 0.97) },
            { minPacks: 10, price: round2(price * 0.94) },
            { minPacks: 25, price: round2(price * 0.9) },
          ],
          createdAt: new Date().toISOString(),
          active: true,
        };
        db.products.push(product);
        bySupplierCode.set(item.code, product);
        report.created += 1;
      }
    }

    // Бейдж «Новинка» — позиции с самыми свежими кодами поставщика (коды растут во времени).
    const imported = db.products.filter((p) => p.supplierCode && /^\d+$/.test(p.supplierCode));
    const codes = imported.map((p) => Number(p.supplierCode)).sort((a, b) => b - a);
    const threshold = codes[Math.min(codes.length - 1, Math.floor(codes.length * 0.03))] ?? 0;
    for (const p of imported) {
      const isNew = Number(p.supplierCode) >= threshold;
      const badges = new Set(p.badges);
      if (isNew) badges.add("new");
      else badges.delete("new");
      p.badges = [...badges];
    }
  });

  return report;
}

/** Чтение .xlsx из папки на сервере. */
export function readDirectory(dir: string): Array<{ name: string; buffer: Buffer }> {
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith(".xlsx") && !f.startsWith("~$"))
    .sort();
  return files.map((name) => ({ name, buffer: fs.readFileSync(path.join(dir, name)) }));
}

export function catalogStats() {
  const db = getDb();
  return {
    products: db.products.length,
    imported: db.products.filter((p) => p.supplierCode).length,
    withImages: db.products.filter((p) => p.images.length > 0).length,
    sections: db.categories.filter((c) => c.parentId === null).length,
    subcategories: db.categories.filter((c) => c.parentId !== null).length,
  };
}
