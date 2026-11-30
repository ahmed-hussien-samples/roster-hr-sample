import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import type { Entity, Field } from '../shared/types.ts';
import { applyComputed } from '../shared/compute.ts';
import { config } from '../app.config.ts';
import { entities as allEntities } from '../schema.ts';
import { seed } from '../seed.ts';
import { hooks } from '../hooks.ts';
import { migrate, openDb, type Db } from './db.ts';
import { checkPassword, hashPassword, signToken, verifyToken } from './auth.ts';

export const activeEntities: Entity[] = allEntities.filter((e) => config.modules[e.module] !== false);

function clean(e: Entity, body: Record<string, any>, partial: boolean): { row: Record<string, any>; error?: string } {
  const row: Record<string, any> = {};
  for (const f of e.fields) {
    if (f.computed) continue;
    if (!(f.key in body)) { if (!partial && f.required && f.default === undefined) return { row, error: `${f.key} is required` }; continue; }
    let v = body[f.key];
    if (v === '' || v === undefined) v = null;
    if (v === null && f.required) return { row, error: `${f.key} is required` };
    if (v !== null) {
      if (f.type === 'number' || f.type === 'money') { v = Number(v); if (!Number.isFinite(v)) return { row, error: `${f.key} must be a number` }; }
      else if (f.type === 'bool') v = v ? 1 : 0;
      else if (f.type === 'items') {
        if (!Array.isArray(v)) return { row, error: `${f.key} must be a list` };
        v = JSON.stringify(v.map((i: any) => ({ desc: String(i.desc ?? '').slice(0, 200), qty: Number(i.qty) || 0, price: Number(i.price) || 0 })));
      } else if (f.type === 'select') {
        if (!f.options?.some((o) => o.value === v)) return { row, error: `${f.key} has an invalid value` };
      } else if (f.type === 'ref') { v = Number(v); if (!Number.isInteger(v)) return { row, error: `${f.key} must be an id` }; }
      else if (f.type === 'date') { if (!/^\d{4}-\d{2}-\d{2}/.test(String(v))) return { row, error: `${f.key} must be a date` }; v = String(v).slice(0, 10); }
      else v = String(v).slice(0, 5000);
    }
    row[f.key] = v;
  }
  return { row };
}
const parseOut = (e: Entity, r: any) => {
  const o: any = { ...r };
  for (const f of e.fields) {
    if (f.type === 'items') { try { o[f.key] = r[f.key] ? JSON.parse(r[f.key]) : []; } catch { o[f.key] = []; } }
    if (f.type === 'bool') o[f.key] = !!r[f.key];
  }
  return o;
};
// computed fields are recomputed from parsed rows, then stored
function withComputed(e: Entity, merged: Record<string, any>) {
  const parsed = { ...merged };
  for (const f of e.fields) if (f.type === 'items' && typeof parsed[f.key] === 'string') { try { parsed[f.key] = JSON.parse(parsed[f.key]); } catch { parsed[f.key] = []; } }
  const c = applyComputed(e, parsed);
  const out: Record<string, any> = {};
  for (const f of e.fields) if (f.computed) out[f.key] = c[f.key];
  return out;
}

export async function createApp(db: Db) {
  await migrate(db, activeEntities);
  const seeded = await db.get(`SELECT v FROM meta WHERE k='seeded'`);
  if (!seeded && process.env.SAMPLE_DATA !== 'off') {
    await seed(db, { hashPassword, activeEntities, withComputed, hooks });
    await db.run(`INSERT INTO meta (k,v) VALUES ('seeded','1')`);
    await db.run(`INSERT INTO meta (k,v) VALUES ('sample','1')`);
  } else if (!seeded) {
    await db.run(`INSERT INTO meta (k,v) VALUES ('seeded','1')`);
    const email = process.env.ADMIN_EMAIL || 'admin@example.com';
    await db.insert('users', { email, name: 'Admin', role: 'admin', password: hashPassword(process.env.ADMIN_PASSWORD || 'change-me-now'), active: 1 });
  }
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '200kb' }));
  const wrap = (fn: express.RequestHandler): express.RequestHandler => (req, res, next) => { Promise.resolve(fn(req, res, next)).catch((e) => { console.error(e); res.status(500).json({ error: 'Server error' }); }); };

  // login throttle (per ip, in memory)
  const fails = new Map<string, { n: number; t: number }>();
  app.post('/api/login', wrap(async (req, res) => {
    const ip = req.ip || 'x'; const f = fails.get(ip);
    if (f && f.n >= 8 && Date.now() - f.t < 60_000) return res.status(429).json({ error: 'Too many attempts, try again in a minute' });
    const { email, password } = req.body || {};
    const u = await db.get(`SELECT * FROM users WHERE email=? AND active=1`, [String(email || '').toLowerCase()]);
    if (!u || !checkPassword(String(password || ''), u.password)) {
      fails.set(ip, { n: (f && Date.now() - f.t < 60_000 ? f.n : 0) + 1, t: Date.now() });
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    fails.delete(ip);
    res.json({ token: signToken({ id: u.id, role: u.role }), user: { id: u.id, name: u.name, email: u.email, role: u.role } });
  }));
  app.get('/api/public', wrap(async (_req, res) => {
    const s = await db.get(`SELECT v FROM meta WHERE k='sample'`);
    const demo = !!s && process.env.SHOW_DEMO_LOGINS !== 'off';
    res.json({ sample: !!s, demoUsers: demo ? await db.all(`SELECT email, role FROM users WHERE active=1 ORDER BY id LIMIT 6`) : [] });
  }));

  const auth: express.RequestHandler = wrap(async (req, res, next) => {
    const t = (req.headers.authorization || '').replace(/^Bearer /, '');
    const p = verifyToken(t);
    if (!p) return res.status(401).json({ error: 'Not signed in' });
    const u = await db.get(`SELECT id,name,email,role,active FROM users WHERE id=?`, [p.id]);
    if (!u || !u.active) return res.status(401).json({ error: 'Not signed in' });
    (req as any).user = u; next();
  });
  app.get('/api/me', auth, (req, res) => res.json((req as any).user));
  const roleOk = (req: express.Request, roles: string[]) => roles.includes((req as any).user.role);

  // users (admin only)
  const adminOnly: express.RequestHandler = (req, res, next) => (roleOk(req, ['admin']) ? next() : res.status(403).json({ error: 'Forbidden' }));
  app.get('/api/users', auth, adminOnly, wrap(async (_q, res) => res.json(await db.all(`SELECT id,name,email,role,active FROM users ORDER BY id`))));
  app.post('/api/users', auth, adminOnly, wrap(async (req, res) => {
    const { name, email, role, password } = req.body || {};
    if (!name || !email || !password || String(password).length < 8) return res.status(400).json({ error: 'Name, email and a password of 8+ characters are required' });
    if (!config.roles.some((r) => r.key === role)) return res.status(400).json({ error: 'Invalid role' });
    if (await db.get(`SELECT id FROM users WHERE email=?`, [String(email).toLowerCase()])) return res.status(409).json({ error: 'Email already exists' });
    const id = await db.insert('users', { name: String(name), email: String(email).toLowerCase(), role, password: hashPassword(String(password)), active: 1 });
    res.status(201).json({ id });
  }));
  app.put('/api/users/:id', auth, adminOnly, wrap(async (req, res) => {
    const id = Number(req.params.id); const b = req.body || {};
    if (id === (req as any).user.id && (b.active === false || (b.role && b.role !== 'admin'))) return res.status(400).json({ error: 'You cannot lock yourself out' });
    if (b.role) { if (!config.roles.some((r) => r.key === b.role)) return res.status(400).json({ error: 'Invalid role' }); await db.run(`UPDATE users SET role=? WHERE id=?`, [b.role, id]); }
    if (typeof b.active === 'boolean') await db.run(`UPDATE users SET active=? WHERE id=?`, [b.active ? 1 : 0, id]);
    if (b.password) { if (String(b.password).length < 8) return res.status(400).json({ error: 'Password too short' }); await db.run(`UPDATE users SET password=? WHERE id=?`, [hashPassword(String(b.password)), id]); }
    res.json({ ok: true });
  }));

  for (const e of activeEntities) {
    const base = `/api/e/${e.key}`;
    const canRead: express.RequestHandler = (req, res, next) => (roleOk(req, e.roles.read) ? next() : res.status(403).json({ error: 'Forbidden' }));
    const canWrite: express.RequestHandler = (req, res, next) => (roleOk(req, e.roles.write) ? next() : res.status(403).json({ error: 'Forbidden' }));
    const canDelete: express.RequestHandler = (req, res, next) => (roleOk(req, e.roles.delete ?? e.roles.write) ? next() : res.status(403).json({ error: 'Forbidden' }));
    const order = e.sort ? `${e.sort.field} ${e.sort.dir === 'asc' ? 'ASC' : 'DESC'}` : 'id DESC';
    app.get(base, auth, canRead, wrap(async (_q, res) => res.json((await db.all(`SELECT * FROM ${e.key} ORDER BY ${order}, id DESC`)).map((r) => parseOut(e, r)))));
    // lightweight id/title list for reference pickers: any signed-in user
    app.get(`${base}/options`, auth, wrap(async (_q, res) => res.json(await db.all(`SELECT id, ${e.titleField} AS title FROM ${e.key} ORDER BY ${e.titleField}`))));
    app.post(base, auth, canWrite, wrap(async (req, res) => {
      const { row, error } = clean(e, req.body || {}, false);
      if (error) return res.status(400).json({ error });
      for (const f of e.fields) if (!f.computed && !(f.key in row) && f.default !== undefined) row[f.key] = f.type === 'items' ? JSON.stringify(f.default) : f.default;
      Object.assign(row, withComputed(e, row));
      row.created_at = new Date().toISOString();
      const id = await db.insert(e.key, row);
      const created = parseOut(e, await db.get(`SELECT * FROM ${e.key} WHERE id=?`, [id]));
      await hooks[e.key]?.afterCreate?.(created, { db, insert: (t, o) => db.insert(t, o) });
      res.status(201).json(created);
    }));
    app.put(`${base}/:id`, auth, canWrite, wrap(async (req, res) => {
      const id = Number(req.params.id);
      const cur = await db.get(`SELECT * FROM ${e.key} WHERE id=?`, [id]);
      if (!cur) return res.status(404).json({ error: 'Not found' });
      const { row, error } = clean(e, req.body || {}, true);
      if (error) return res.status(400).json({ error });
      Object.assign(row, withComputed(e, { ...cur, ...row }));
      const keys = Object.keys(row);
      if (keys.length) await db.run(`UPDATE ${e.key} SET ${keys.map((k) => k + '=?').join(',')} WHERE id=?`, [...keys.map((k) => row[k]), id]);
      res.json(parseOut(e, await db.get(`SELECT * FROM ${e.key} WHERE id=?`, [id])));
    }));
    app.delete(`${base}/:id`, auth, canDelete, wrap(async (req, res) => {
      await db.run(`DELETE FROM ${e.key} WHERE id=?`, [Number(req.params.id)]);
      res.json({ ok: true });
    }));
  }
  app.post('/api/admin/reset-sample', auth, adminOnly, wrap(async (_q, res) => {
    if (!(await db.get(`SELECT v FROM meta WHERE k='sample'`))) return res.status(400).json({ error: 'Not a sample database' });
    for (const e of activeEntities) await db.run(`DELETE FROM ${e.key}`);
    await db.run(`DELETE FROM users`);
    await seed(db, { hashPassword, activeEntities, withComputed, hooks });
    res.json({ ok: true });
  }));
  app.use('/api', (_q, res) => res.status(404).json({ error: 'Not found' }));

  const dist = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get('*', (_q, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  return app;
}
export type { Field };
