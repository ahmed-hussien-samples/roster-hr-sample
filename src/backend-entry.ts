// Browser-only backend: the original Express + SQLite API runs in the page via small shims (src/shims).
import { createApp } from '../server/app.ts';
import { openDb } from '../server/db.ts';
let app: any = null; let ready: Promise<void> | null = null;
export function initBackend() { return (ready ||= (async () => { app = await createApp(await openDb()); })()); }
export function resetDemoData() { try { Object.keys(localStorage).filter(k => k.startsWith('roster-demo-db-v1:')).forEach(k => localStorage.removeItem(k)); localStorage.removeItem('roster.token'); } catch {} location.reload(); }
export async function handle(method: string, url: string, body?: unknown, headers: Record<string, string> = {}) { await initBackend(); return app.handle(method, url, body, headers) as Promise<{ status: number; body: any }>; }
