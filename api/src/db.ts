import type {Entity} from '../../shared/types.ts';

export const PFX = 'rh';
export type Sql = any;
export const tbl = (key: string) => `${PFX}_${key}`;
const colType = (t: string) => (t === 'number' || t === 'money' ? 'DOUBLE PRECISION' : t === 'bool' || t === 'ref' ? 'INTEGER' : 'TEXT');

export async function migrate(sql: Sql, entities: Entity[]) {
  await sql.query(`CREATE TABLE IF NOT EXISTS ${tbl('workspaces')} (id uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), last_seen timestamptz NOT NULL DEFAULT now())`);
  await sql.query(`CREATE TABLE IF NOT EXISTS ${tbl('users')} (ws uuid NOT NULL REFERENCES ${tbl('workspaces')}(id) ON DELETE CASCADE, id int NOT NULL, email text NOT NULL, name text NOT NULL, role text NOT NULL, password text NOT NULL, active int NOT NULL DEFAULT 1, created_at text, PRIMARY KEY (ws, id), UNIQUE (ws, email))`);
  for (const e of entities) {
    const cols = e.fields.map((f) => `"${f.key}" ${colType(f.type)}`).join(', ');
    await sql.query(`CREATE TABLE IF NOT EXISTS ${tbl(e.key)} (ws uuid NOT NULL REFERENCES ${tbl('workspaces')}(id) ON DELETE CASCADE, id int NOT NULL, created_at text, ${cols}, PRIMARY KEY (ws, id))`);
  }
}

/** Collects the seed rows in memory (ids from 1), then writes each table with one statement. */
export class SeedDb {
  rows: Record<string, any[]> = {};
  counters: Record<string, number> = {};
  constructor(public sql: Sql, public ws: string) {}
  async insert(table: string, obj: Record<string, any>): Promise<number> {
    const id = (this.counters[table] = (this.counters[table] || 0) + 1);
    (this.rows[table] ||= []).push({...obj, id, ws: this.ws});
    return id;
  }
  queries(): any[] {
    return Object.entries(this.rows).map(([t, rows]) =>
      this.sql.query(`INSERT INTO ${tbl(t)} SELECT * FROM jsonb_populate_recordset(null::${tbl(t)}, $1::jsonb)`, [JSON.stringify(rows)]));
  }
}

export async function ensureWorkspace(sql: Sql, ws: string, seedInto: (db: SeedDb) => Promise<void>) {
  const hit = await sql.query(`UPDATE ${tbl('workspaces')} SET last_seen=now() WHERE id=$1 RETURNING id`, [ws]);
  if (hit.length) return;
  const db = new SeedDb(sql, ws);
  await seedInto(db);
  try {
    await sql.transaction([sql.query(`INSERT INTO ${tbl('workspaces')} (id) VALUES ($1)`, [ws]), ...db.queries()]);
  } catch (e) {
    if (!(await sql.query(`SELECT id FROM ${tbl('workspaces')} WHERE id=$1`, [ws])).length) throw e;
  }
}
