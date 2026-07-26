import fs from "node:fs";
import path from "node:path";
import { buildSeed } from "./seed";
import type { DB } from "./types";

/**
 * Хранилище MVP: JSON-файл, загруженный в память.
 * Весь доступ идёт через getDb()/mutate(), поэтому замена на PostgreSQL/1С
 * затрагивает только этот модуль и src/lib/repo.ts.
 */

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "db.json");

interface Holder {
  db: DB | null;
  timer: NodeJS.Timeout | null;
}

const holder: Holder = ((globalThis as unknown as { __upakDb?: Holder }).__upakDb ??= {
  db: null,
  timer: null,
});

/** Дозаполняем поля, появившиеся после создания файла данных. */
function migrate(db: DB): DB {
  for (const product of db.products) {
    if (!Array.isArray(product.images)) product.images = [];
  }
  return db;
}

function load(): DB {
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      return migrate(JSON.parse(raw) as DB);
    } catch {
      // повреждённый файл — пересоздаём из сидов
    }
  }
  const seeded = buildSeed();
  persist(seeded);
  return seeded;
}

function persist(db: DB) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(db), "utf8");
}

export function getDb(): DB {
  if (!holder.db) holder.db = load();
  return holder.db;
}

/** Отложенная запись на диск — операции чтения не блокируются. */
export function scheduleSave() {
  if (holder.timer) clearTimeout(holder.timer);
  holder.timer = setTimeout(() => {
    holder.timer = null;
    if (holder.db) persist(holder.db);
  }, 150);
}

export function mutate<T>(fn: (db: DB) => T): T {
  const db = getDb();
  const result = fn(db);
  scheduleSave();
  return result;
}

export function resetDb() {
  holder.db = buildSeed();
  persist(holder.db);
}

export function nextId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
