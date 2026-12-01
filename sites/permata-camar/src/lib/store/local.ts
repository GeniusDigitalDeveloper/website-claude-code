import type { Koleksi, Store, Tulis } from "./types";

const KEY = "permata-camar:v1";
type DB = Partial<Record<Koleksi, Record<string, object>>>;

function baca(): DB {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") as DB;
  } catch {
    return {};
  }
}
function simpan(db: DB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch (e) {
    throw new Error("Storan browser penuh atau disekat: " + (e as Error).message);
  }
}
const salin = <T,>(o: T): T => JSON.parse(JSON.stringify(o));

export function localStore(): Store {
  return {
    mode: "demo",
    async list<T>(col: Koleksi, where?: [string, unknown]) {
      const rows = Object.values(baca()[col] ?? {}) as Record<string, unknown>[];
      const f = where ? rows.filter((r) => r[where[0]] === where[1]) : rows;
      return salin(f) as T[];
    },
    async get<T>(col: Koleksi, id: string) {
      const r = baca()[col]?.[id];
      return r ? (salin(r) as T) : null;
    },
    async set(col, id, data) {
      const db = baca();
      db[col] = { ...(db[col] ?? {}), [id]: salin({ ...data, id }) };
      simpan(db);
    },
    async remove(col, id) {
      const db = baca();
      if (db[col]) delete db[col]![id];
      simpan(db);
    },
    async batch(ops: Tulis[]) {
      const db = baca();
      for (const op of ops) {
        db[op.col] = db[op.col] ?? {};
        if (op.data === null) delete db[op.col]![op.id];
        else db[op.col]![op.id] = salin({ ...op.data, id: op.id });
      }
      simpan(db);
    },
  };
}

export function resetDemo() {
  localStorage.removeItem(KEY);
}
