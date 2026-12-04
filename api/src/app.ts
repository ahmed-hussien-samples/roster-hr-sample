import {Hono} from 'hono';
import {cors} from 'hono/cors';
import {neon} from '@neondatabase/serverless';
import type {Entity} from '../../web/shared/types.ts';
import {applyComputed} from '../../web/shared/compute.ts';
import {config} from '../../web/app.config.ts';
import {entities as allEntities} from '../../web/schema.ts';
import {seed} from '../../web/seed.ts';
import {hooks} from '../../web/hooks.ts';
import {ensureWorkspace, migrate, tbl} from './db';
import type {Env} from './types';

const activeEntities: Entity[] = allEntities.filter((e) => config.modules[e.module] !== false);
const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
class HttpError extends Error { constructor(public code: number, msg: string) { super(msg); } }
const bad = (m: string) => new HttpError(400, m);

// Demo-only password hash for fictional demo logins (fine for sample data, not for real accounts).
const mix = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(16).padStart(8, '0'); };
const hashPassword = (pw: string) => { const salt = Math.random().toString(16).slice(2, 10); return salt + ':' + mix(salt + '|' + pw) + mix(pw + '|' + salt); };
const checkPassword = (pw: string, stored: string) => { const [salt, h] = stored.split(':'); return !!salt && h === mix(salt + '|' + pw) + mix(pw + '|' + salt); };

const enc = new TextEncoder();
async function hmac(key: string, msg: string) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function same(a: string, b: string) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

function clean(e: Entity, body: Record<string, any>, partial: boolean): Record<string, any> {
  const row: Record<string, any> = {};
  for (const f of e.fields) {
    if (f.computed) continue;
    if (!(f.key in body)) { if (!partial && f.required && f.default === undefined) throw bad(`${f.key} is required`); continue; }
    let v = body[f.key];
    if (v === '' || v === undefined) v = null;
    if (v === null && f.required) throw bad(`${f.key} is required`);
    if (v !== null) {
      if (f.type === 'number' || f.type === 'money') { v = Number(v); if (!Number.isFinite(v)) throw bad(`${f.key} must be a number`); }
      else if (f.type === 'bool') v = v ? 1 : 0;
      else if (f.type === 'items') {
        if (!Array.isArray(v)) throw bad(`${f.key} must be a list`);
        v = JSON.stringify(v.slice(0, 100).map((i: any) => ({desc: String(i.desc ?? '').slice(0, 200), qty: Number(i.qty) || 0, price: Number(i.price) || 0})));
      } else if (f.type === 'select') { if (!f.options?.some((o) => o.value === v)) throw bad(`${f.key} has an invalid value`); }
      else if (f.type === 'ref') { v = Number(v); if (!Number.isInteger(v)) throw bad(`${f.key} must be an id`); }
      else if (f.type === 'date') { if (!/^\d{4}-\d{2}-\d{2}/.test(String(v))) throw bad(`${f.key} must be a date`); v = String(v).slice(0, 10); }
      else v = String(v).slice(0, 5000);
    }
    row[f.key] = v;
  }
  return row;
}
const parseOut = (e: Entity, r: any) => {
  const {ws: _ws, ...o} = r;
  for (const f of e.fields) {
    if (f.type === 'items') { try { o[f.key] = r[f.key] ? JSON.parse(r[f.key]) : []; } catch { o[f.key] = []; } }
    if (f.type === 'bool') o[f.key] = !!r[f.key];
  }
  return o;
};
function withComputed(e: Entity, merged: Record<string, any>) {
  const parsed = {...merged};
  for (const f of e.fields) if (f.type === 'items' && typeof parsed[f.key] === 'string') { try { parsed[f.key] = JSON.parse(parsed[f.key]); } catch { parsed[f.key] = []; } }
  const c = applyComputed(e, parsed);
  const out: Record<string, any> = {};
  for (const f of e.fields) if (f.computed) out[f.key] = c[f.key];
  return out;
}

export function createApp() {
  const app = new Hono<{Bindings: Env}>();
  app.use('*', async (c, next) => {
    const allowed = (c.env.ALLOWED_ORIGINS ?? '*').split(',').map((s) => s.trim());
    return cors({origin: (o) => (allowed.includes('*') || allowed.includes(o) ? o : ''), allowHeaders: ['Content-Type', 'X-Workspace', 'Authorization'], allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], maxAge: 86400})(c, next);
  });
  app.get('/api/health', async (c) => { const r = await (neon(c.env.DATABASE_URL) as any)`SELECT 1 AS ok`; return c.json({ok: r[0].ok === 1, service: config.brand.name.en}); });
  app.post('/api/migrate', async (c) => {
    if (!c.env.ADMIN_KEY || c.req.header('X-Admin') !== c.env.ADMIN_KEY) return c.json({error: 'forbidden'}, 403);
    await migrate(neon(c.env.DATABASE_URL), activeEntities);
    return c.json({ok: true});
  });

  const seedInto = (db: any) => seed(db, {hashPassword, activeEntities, withComputed, hooks});
  const fails = new Map<string, {n: number; t: number}>();

  app.all('/api/*', async (c) => {
    const send = (code: number, obj: any) => c.json(obj, code as any);
    try {
      const ws = c.req.header('X-Workspace') ?? '';
      if (!uuidRe.test(ws)) throw bad('missing-workspace');
      const sql = neon(c.env.DATABASE_URL) as any;
      await ensureWorkspace(sql, ws, seedInto);
      const Q = (t: string, ...p: any[]) => sql.query(t, p) as Promise<any[]>;
      const secret = c.env.SESSION_SECRET ?? c.env.ADMIN_KEY ?? 'dev';
      const method = c.req.method;
      let body: any = {};
      if (method !== 'GET' && method !== 'DELETE') body = await c.req.json().catch(() => ({}));
      const path = c.req.path;
      const U = tbl('users');

      if (path === '/api/public') {
        return send(200, {sample: true, demoUsers: await Q(`SELECT email, role FROM ${U} WHERE ws=$1 AND active=1 ORDER BY id LIMIT 6`, ws)});
      }
      if (path === '/api/login' && method === 'POST') {
        const ip = c.req.header('cf-connecting-ip') ?? 'x'; const f = fails.get(ip);
        if (f && f.n >= 8 && Date.now() - f.t < 60_000) throw new HttpError(429, 'Too many attempts, try again in a minute');
        const u = (await Q(`SELECT * FROM ${U} WHERE ws=$1 AND email=$2 AND active=1`, ws, String(body.email || '').toLowerCase()))[0];
        if (!u || !checkPassword(String(body.password || ''), u.password)) {
          fails.set(ip, {n: (f && Date.now() - f.t < 60_000 ? f.n : 0) + 1, t: Date.now()});
          throw new HttpError(401, 'Invalid email or password');
        }
        fails.delete(ip);
        const b = btoa(JSON.stringify({id: u.id, ws, exp: Date.now() + 12 * 3600e3}));
        return send(200, {token: b + '.' + (await hmac(secret, b)), user: {id: u.id, name: u.name, email: u.email, role: u.role}});
      }
      const [b, sig] = (c.req.header('Authorization') ?? '').replace('Bearer ', '').split('.');
      if (!b || !sig || !same(await hmac(secret, b), sig)) throw new HttpError(401, 'Not signed in');
      let d: any; try { d = JSON.parse(atob(b)); } catch { throw new HttpError(401, 'Not signed in'); }
      if (d.exp < Date.now() || d.ws !== ws) throw new HttpError(401, 'Not signed in');
      const user = (await Q(`SELECT id,name,email,role,active FROM ${U} WHERE ws=$1 AND id=$2`, ws, d.id))[0];
      if (!user || !user.active) throw new HttpError(401, 'Not signed in');
      const forbid = () => new HttpError(403, 'Forbidden');
      const isAdmin = user.role === 'admin';

      if (path === '/api/me') return send(200, user);

      if (path === '/api/users' || path.startsWith('/api/users/')) {
        if (!isAdmin) throw forbid();
        if (path === '/api/users' && method === 'GET') return send(200, await Q(`SELECT id,name,email,role,active FROM ${U} WHERE ws=$1 ORDER BY id`, ws));
        if (path === '/api/users' && method === 'POST') {
          const {name, email, role, password} = body;
          if (!name || !email || !password || String(password).length < 8) throw bad('Name, email and a password of 8+ characters are required');
          if (!config.roles.some((r) => r.key === role)) throw bad('Invalid role');
          if ((await Q(`SELECT id FROM ${U} WHERE ws=$1 AND email=$2`, ws, String(email).toLowerCase())).length) throw new HttpError(409, 'Email already exists');
          const id = (await Q(`SELECT COALESCE(MAX(id),0)+1 AS n FROM ${U} WHERE ws=$1`, ws))[0].n;
          await Q(`INSERT INTO ${U} (ws,id,name,email,role,password,active,created_at) VALUES ($1,$2,$3,$4,$5,$6,1,$7)`, ws, id, String(name).slice(0, 100), String(email).toLowerCase().slice(0, 200), role, hashPassword(String(password)), new Date().toISOString());
          return send(201, {id});
        }
        const uid = Number(path.split('/')[3]);
        if (method === 'PUT' && Number.isInteger(uid)) {
          if (uid === user.id && (body.active === false || (body.role && body.role !== 'admin'))) throw bad('You cannot lock yourself out');
          if (body.role) { if (!config.roles.some((r) => r.key === body.role)) throw bad('Invalid role'); await Q(`UPDATE ${U} SET role=$3 WHERE ws=$1 AND id=$2`, ws, uid, body.role); }
          if (typeof body.active === 'boolean') await Q(`UPDATE ${U} SET active=$3 WHERE ws=$1 AND id=$2`, ws, uid, body.active ? 1 : 0);
          if (body.password) { if (String(body.password).length < 8) throw bad('Password too short'); await Q(`UPDATE ${U} SET password=$3 WHERE ws=$1 AND id=$2`, ws, uid, hashPassword(String(body.password))); }
          return send(200, {ok: true});
        }
      }

      if (path === '/api/admin/reset-sample' && method === 'POST') {
        if (!isAdmin) throw forbid();
        await Q(`DELETE FROM ${tbl('workspaces')} WHERE id=$1`, ws);
        await ensureWorkspace(sql, ws, seedInto);
        return send(200, {ok: true});
      }

      const m = path.match(/^\/api\/e\/([a-z_]+)(?:\/(options|\d+))?$/);
      const e = m && activeEntities.find((x) => x.key === m[1]);
      if (m && e) {
        const T = tbl(e.key); const sub = m[2];
        const roleOk = (roles: string[]) => roles.includes(user.role);
        if (sub === 'options' && method === 'GET') return send(200, await Q(`SELECT id, "${e.titleField}" AS title FROM ${T} WHERE ws=$1 ORDER BY "${e.titleField}"`, ws));
        if (!sub && method === 'GET') {
          if (!roleOk(e.roles.read)) throw forbid();
          const order = e.sort ? `"${e.sort.field}" ${e.sort.dir === 'asc' ? 'ASC' : 'DESC'}, id DESC` : 'id DESC';
          return send(200, (await Q(`SELECT * FROM ${T} WHERE ws=$1 ORDER BY ${order}`, ws)).map((r) => parseOut(e, r)));
        }
        if (!sub && method === 'POST') {
          if (!roleOk(e.roles.write)) throw forbid();
          const row = clean(e, body, false);
          for (const f of e.fields) if (!f.computed && !(f.key in row) && f.default !== undefined) row[f.key] = f.type === 'items' ? JSON.stringify(f.default) : f.default;
          Object.assign(row, withComputed(e, row));
          row.created_at = new Date().toISOString();
          const count = (await Q(`SELECT COUNT(*)::int AS n FROM ${T} WHERE ws=$1`, ws))[0].n;
          if (count >= 500) throw bad('Sample limit reached (500 rows). Use "Reset sample data" to start over.');
          const nid = (await Q(`SELECT COALESCE(MAX(id),0)+1 AS n FROM ${T} WHERE ws=$1`, ws))[0].n;
          const keys = Object.keys(row);
          await Q(`INSERT INTO ${T} (ws,id,${keys.map((k) => `"${k}"`).join(',')}) VALUES ($1,$2,${keys.map((_, i) => '$' + (i + 3))})`, ws, nid, ...keys.map((k) => row[k]));
          const created = parseOut(e, (await Q(`SELECT * FROM ${T} WHERE ws=$1 AND id=$2`, ws, nid))[0]);
          const h = hooks[e.key]?.afterCreate;
          if (h) {
            const buf: Record<string, any[]> = {}; const base: Record<string, number> = {};
            await h(created, {db: sql, insert: async (t: string, o: any) => {
              if (base[t] === undefined) base[t] = Number((await Q(`SELECT COALESCE(MAX(id),0) AS m FROM ${tbl(t)} WHERE ws=$1`, ws))[0].m);
              const id = ++base[t]; (buf[t] ||= []).push({...o, id, ws}); return id;
            }} as any);
            for (const [t, rows] of Object.entries(buf)) await Q(`INSERT INTO ${tbl(t)} SELECT * FROM jsonb_populate_recordset(null::${tbl(t)}, $1::jsonb)`, JSON.stringify(rows));
          }
          return send(201, created);
        }
        if (sub && method === 'PUT') {
          if (!roleOk(e.roles.write)) throw forbid();
          const id = Number(sub);
          const cur = (await Q(`SELECT * FROM ${T} WHERE ws=$1 AND id=$2`, ws, id))[0];
          if (!cur) throw new HttpError(404, 'Not found');
          const row = clean(e, body, true);
          Object.assign(row, withComputed(e, {...cur, ...row}));
          const keys = Object.keys(row);
          if (keys.length) await Q(`UPDATE ${T} SET ${keys.map((k, i) => `"${k}"=$${i + 3}`).join(',')} WHERE ws=$1 AND id=$2`, ws, id, ...keys.map((k) => row[k]));
          return send(200, parseOut(e, (await Q(`SELECT * FROM ${T} WHERE ws=$1 AND id=$2`, ws, id))[0]));
        }
        if (sub && method === 'DELETE') {
          if (!roleOk(e.roles.delete ?? e.roles.write)) throw forbid();
          await Q(`DELETE FROM ${T} WHERE ws=$1 AND id=$2`, ws, Number(sub));
          return send(200, {ok: true});
        }
      }
      throw new HttpError(404, 'Not found');
    } catch (err: any) {
      if (err instanceof HttpError) return c.json({error: err.message}, err.code as any);
      console.error(err);
      return c.json({error: 'Server error'}, 500);
    }
  });
  return app;
}
