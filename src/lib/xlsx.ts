import { inflateRawSync } from "node:zlib";

/**
 * Минимальный ридер .xlsx без внешних зависимостей:
 * распаковка ZIP + разбор листа, общих строк и якорей встроенных картинок.
 */

interface ZipEntry {
  name: string;
  offset: number;
  method: number;
  compressedSize: number;
}

function readZipEntries(buf: Buffer): Map<string, ZipEntry> {
  const entries = new Map<string, ZipEntry>();
  // End of Central Directory ищем с конца.
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0 && i > buf.length - 66000; i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Не найден каталог ZIP — файл повреждён или это не .xlsx");

  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);

  for (let i = 0; i < count; i += 1) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const compressedSize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const offset = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    entries.set(name, { name, offset, method, compressedSize });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function readEntry(buf: Buffer, entry: ZipEntry): Buffer {
  const nameLen = buf.readUInt16LE(entry.offset + 26);
  const extraLen = buf.readUInt16LE(entry.offset + 28);
  const start = entry.offset + 30 + nameLen + extraLen;
  const raw = buf.subarray(start, start + entry.compressedSize);
  return entry.method === 0 ? Buffer.from(raw) : inflateRawSync(raw);
}

const unescapeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#10;/g, "\n")
    .replace(/&amp;/g, "&");

function columnIndex(ref: string): number {
  const letters = ref.match(/^[A-Z]+/)?.[0] ?? "A";
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export interface SheetRow {
  /** Номер строки в листе (1-based), как в Excel. */
  rowNum: number;
  /** Значения ячеек по индексу колонки (0 = A). */
  cells: string[];
}

export interface XlsxImage {
  /** Имя файла внутри xl/media. */
  name: string;
  data: Buffer;
  extension: string;
}

export interface Workbook {
  rows: SheetRow[];
  /** Номер строки листа → картинка, привязанная к этой строке. */
  imagesByRow: Map<number, XlsxImage>;
}

export function readWorkbook(buf: Buffer): Workbook {
  const zip = readZipEntries(buf);
  const text = (name: string) => {
    const e = zip.get(name);
    return e ? readEntry(buf, e).toString("utf8") : "";
  };

  // Общие строки.
  const sharedXml = text("xl/sharedStrings.xml");
  const shared: string[] = [];
  for (const si of sharedXml.split("<si>").slice(1)) {
    shared.push(unescapeXml([...si.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join("")));
  }

  // Первый лист.
  const sheetName = [...zip.keys()].find((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)) ?? "xl/worksheets/sheet1.xml";
  const sheetXml = text(sheetName);

  const rows: SheetRow[] = [];
  for (const rowXml of sheetXml.split("<row ").slice(1)) {
    const rowNum = Number(rowXml.match(/r="(\d+)"/)?.[1] ?? 0);
    const cells: string[] = [];
    for (const m of rowXml.matchAll(/<c r="([A-Z]+\d+)"([^>]*)>([\s\S]*?)<\/c>/g)) {
      const [, ref, attrs, body] = m;
      const type = attrs.match(/t="([^"]+)"/)?.[1];
      const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      const inline = body.match(/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>/)?.[1];
      let value = "";
      if (type === "s") value = shared[Number(v)] ?? "";
      else if (type === "inlineStr") value = unescapeXml(inline ?? "");
      else value = v ?? "";
      cells[columnIndex(ref)] = value;
    }
    rows.push({ rowNum, cells });
  }

  // Картинки: drawing-якоря дают строку листа, rels — файл в xl/media.
  const imagesByRow = new Map<number, XlsxImage>();
  const drawingName = [...zip.keys()].find((n) => /^xl\/drawings\/drawing\d+\.xml$/.test(n));
  if (drawingName) {
    const relsName = drawingName.replace(/drawings\/(drawing\d+\.xml)$/, "drawings/_rels/$1.rels");
    const rels = text(relsName);
    const relMap = new Map<string, string>();
    for (const m of rels.matchAll(/Id="([^"]+)"[^>]*Target="([^"]+)"/g)) {
      relMap.set(m[1], m[2].replace(/^\.\.\//, "xl/"));
    }
    const drawing = text(drawingName);
    for (const anchor of drawing.split(/<xdr:(?:one|two)CellAnchor/).slice(1)) {
      const row = anchor.match(/<xdr:from>[\s\S]*?<xdr:row>(\d+)<\/xdr:row>/)?.[1];
      const embed = anchor.match(/r:embed="([^"]+)"/)?.[1];
      if (row === undefined || !embed) continue;
      const target = relMap.get(embed);
      if (!target) continue;
      const entry = zip.get(target);
      if (!entry) continue;
      const name = target.split("/").pop() ?? target;
      imagesByRow.set(Number(row) + 1, {
        name,
        data: readEntry(buf, entry),
        extension: (name.split(".").pop() ?? "jpg").toLowerCase(),
      });
    }
  }

  return { rows, imagesByRow };
}
