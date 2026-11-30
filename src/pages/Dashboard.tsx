import { useEffect, useState } from 'react';
import { config } from '../../app.config.ts';
import type { Entity } from '../../shared/types.ts';
import { inWhere } from '../../shared/compute.ts';
import { api } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { Card } from '../components/ui/index.tsx';

export function Dashboard({ entities }: { entities: Entity[] }) {
  const { l, money, t } = useI18n();
  const [data, setData] = useState<Record<string, any[]> | null>(null);
  useEffect(() => {
    const keys = [...new Set([...config.dashboard.cards.map((c) => c.entity), ...config.dashboard.charts.map((c) => c.entity)])].filter((k) => entities.some((e) => e.key === k));
    Promise.all(keys.map((k) => api<any[]>(`/e/${k}`).then((r) => [k, r] as const))).then((x) => setData(Object.fromEntries(x)));
  }, [entities]);
  if (!data) return null;
  const cards = config.dashboard.cards.filter((c) => data[c.entity]);
  const charts = config.dashboard.charts.filter((c) => data[c.entity]);
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="text-xl font-semibold">{t('dashboard')}</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c, i) => {
          const rows = data[c.entity].filter((r) => inWhere(r, c.where));
          const val = c.agg === 'count' ? rows.length : rows.reduce((s, r) => s + (Number(r[c.field!]) || 0), 0);
          return <Card key={i} className="p-4"><div className="text-xs text-muted-foreground sm:text-sm">{l(c.label)}</div><div className="mt-1 text-xl font-semibold sm:text-2xl">{c.format === 'money' ? money(val) : new Intl.NumberFormat(undefined).format(val)}</div></Card>;
        })}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {charts.map((c, i) => {
          const ent = entities.find((e) => e.key === c.entity)!;
          const f = ent.fields.find((x) => x.key === c.groupBy)!;
          const groups = (f.options ?? []).map((o) => {
            const rs = data[c.entity].filter((r) => r[c.groupBy] === o.value && inWhere(r, c.where));
            return { label: l(o.label), v: c.agg === 'count' ? rs.length : rs.reduce((s, r) => s + (Number(r[c.field!]) || 0), 0) };
          });
          const max = Math.max(1, ...groups.map((g) => g.v));
          return (
            <Card key={i} className="p-4"><h2 className="mb-3 text-sm font-medium">{l(c.label)}</h2>
              <div className="space-y-2">{groups.map((g) => (
                <div key={g.label} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-2 text-xs sm:text-sm">
                  <span className="truncate">{g.label}</span>
                  <div className="h-3 rounded-sm bg-muted"><div className="h-3 rounded-sm bg-primary" style={{ width: `${(g.v / max) * 100}%` }} /></div>
                  <span dir="ltr" className="tabular-nums">{c.agg === 'sum' ? money(g.v) : g.v}</span></div>))}</div></Card>);
        })}
      </div>
    </div>
  );
}
