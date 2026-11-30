import Database from 'better-sqlite3';
// Tiny DB adapter. SQLite (node:sqlite, zero setup) by default; Postgres when DATABASE_URL is set.
import type { Entity } from '../shared/types.ts';
export interface Db {
  kind: 'sqlite' | 'pg';
  all(sql: string, params?: any[]): Promise<any[]>;
  get(sql: string, params?: any[]): Promise<any | undefined>;
  run(sql: string, params?: any[]): Promise<void>;
  insert(table: string, obj: Record<string, any>): Promise<number>;
  close(): Promise<void>;
}
export async function openDb(): Promise<Db> {
  const DatabaseSync: any = Database;
  const file = process.env.DB_FILE || 'data.db';
  const db = new DatabaseSync(file);
  
  return {
    kind: 'sqlite',
    all: async (s, p = []) => db.prepare(s).all(...p) as any[],
    get: async (s, p = []) => db.prepare(s).get(...p) as any,
    run: async (s, p = []) => { db.prepare(s).run(...p); },
    insert: async (t, o) => {
      const k = Object.keys(o);
      const r = db.prepare(`INSERT INTO ${t} (${k.join(',')}) VALUES (${k.map(() => '?').join(',')})`).run(...k.map((x) => o[x]));
      return Number(r.lastInsertRowid);
    },
    close: async () => { db.close(); },
  };
}
const colType = (db: Db, t: string) => {
  const num = t === 'number' || t === 'money';
  if (db.kind === 'pg') return num ? 'DOUBLE PRECISION' : t === 'bool' || t === 'ref' ? 'INTEGER' : 'TEXT';
  return num ? 'REAL' : t === 'bool' || t === 'ref' ? 'INTEGER' : 'TEXT';
};
export async function migrate(db: Db, entities: Entity[]) {
  const pk = db.kind === 'pg' ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
  await db.run(`CREATE TABLE IF NOT EXISTS users (id ${pk}, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL, password TEXT NOT NULL, active INTEGER DEFAULT 1)`);
  await db.run(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`);
  for (const e of entities) {
    const cols = e.fields.map((f) => `${f.key} ${colType(db, f.type)}`).join(', ');
    await db.run(`CREATE TABLE IF NOT EXISTS ${e.key} (id ${pk}, created_at TEXT, ${cols})`);
  }
}
