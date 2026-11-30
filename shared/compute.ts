import type { Entity } from './types.ts';
export type Row = Record<string, any>;
export function itemsTotal(items: unknown): number {
  if (!Array.isArray(items)) return 0;
  return round(items.reduce((s, i) => s + (Number(i?.qty) || 0) * (Number(i?.price) || 0), 0));
}
export const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
/** Apply computed fields in declared order. Returns a new row. */
export function applyComputed(entity: Entity, row: Row): Row {
  const out: Row = { ...row };
  for (const f of entity.fields) {
    const c = f.computed;
    if (!c) continue;
    if (c.op === 'items') out[f.key] = itemsTotal(out[c.from]);
    else if (c.op === 'sum') {
      const a = c.add.reduce((s, k) => s + (Number(out[k]) || 0), 0);
      const b = (c.sub || []).reduce((s, k) => s + (Number(out[k]) || 0), 0);
      out[f.key] = round(a - b);
    } else if (c.op === 'mul') out[f.key] = round((Number(out[c.of[0]]) || 0) * (Number(out[c.of[1]]) || 0));
    else if (c.op === 'pct') out[f.key] = round(((Number(out[c.of]) || 0) * (Number(out[c.rate]) || 0)) / 100);
  }
  return out;
}
export function inWhere(row: Row, w?: { field: string; in?: string[]; notIn?: string[] }): boolean {
  if (!w) return true;
  const v = String(row[w.field] ?? '');
  if (w.in && !w.in.includes(v)) return false;
  if (w.notIn && w.notIn.includes(v)) return false;
  return true;
}
export function monthOf(d: unknown): string { return typeof d === 'string' && d.length >= 7 ? d.slice(0, 7) : ''; }
