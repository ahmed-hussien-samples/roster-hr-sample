export const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
export const PASSWORD = 'demo1234';
export async function addUsers(ctx: any, list: [string, string, string][]) {
  for (const [name, email, role] of list) await ctx.db.insert('users', { name, email, role, password: ctx.hashPassword(PASSWORD), active: 1 });
}
export async function put(ctx: any, key: string, row: Record<string, any>): Promise<number | null> {
  const e = ctx.activeEntities.find((x: any) => x.key === key);
  if (!e) return null;
  const r: Record<string, any> = { ...row };
  Object.assign(r, ctx.withComputed(e, r));
  for (const f of e.fields) if (f.type === 'items' && Array.isArray(r[f.key])) r[f.key] = JSON.stringify(r[f.key]);
  for (const f of e.fields) if (f.type === 'bool') r[f.key] = r[f.key] ? 1 : 0;
  r.created_at = new Date().toISOString();
  const id = await ctx.db.insert(key, r);
  if (ctx.hooks[key]?.afterCreate) {
    const parsed: any = { ...r, id };
    for (const f of e.fields) if (f.type === 'items') parsed[f.key] = JSON.parse(r[f.key] || '[]');
    await ctx.hooks[key].afterCreate(parsed, { db: ctx.db, insert: (t: string, o: any) => ctx.db.insert(t, o) });
  }
  return id;
}
