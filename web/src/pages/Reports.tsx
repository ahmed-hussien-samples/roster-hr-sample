import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { config } from '../../app.config.ts';
import { entities } from '../../schema.ts';
import { inWhere, monthOf, round } from '../../shared/compute.ts';
import { api } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { Button, Card, Select } from '../components/ui/index.tsx';

export function Reports() {
  const { t, l, money, lang } = useI18n();
  const reports = config.reports.filter((r) => config.modules[entities.find((e) => e.key === r.entity)?.module ?? ''] !== false);
  const [key, setKey] = useState(reports[0]?.key);
  const rep = reports.find((r) => r.key === key);
  const [rows, setRows] = useState<any[]>([]);
  const [opts, setOpts] = useState<Record<string, string>>({});
  useEffect(() => { if (!rep) return; api<any[]>(`/e/${rep.entity}`).then(setRows).catch(() => setRows([]));
    const g = entities.find((e) => e.key === rep.entity)?.fields.find((f) => f.key === rep.groupField);
    if (g?.type === 'ref') api<any[]>(`/e/${g.ref}/options`).then((o) => setOpts(Object.fromEntries(o.map((x) => [String(x.id), x.title])))); }, [rep]);
  const ent = entities.find((e) => e.key === rep?.entity);
  const table = useMemo(() => {
    if (!rep || !ent) return [];
    const m = new Map<string, { label: string; sums: number[]; n: number }>();
    for (const r of rows.filter((x) => inWhere(x, rep.where))) {
      const period = rep.period === 'month' ? monthOf(r[rep.dateField]) : '';
      const gv = rep.groupField ? r[rep.groupField] : '';
      const gf = ent.fields.find((f) => f.key === rep.groupField);
      const gl = gf?.type === 'select' ? l(gf.options?.find((o) => o.value === gv)?.label) : gf?.type === 'ref' ? opts[String(gv)] ?? String(gv) : String(gv ?? '');
      const k = `${period}|${gv}`;
      const cur = m.get(k) ?? { label: [period, gl].filter(Boolean).join(' · '), sums: rep.sumFields.map(() => 0), n: 0 };
      rep.sumFields.forEach((f, i) => (cur.sums[i] += Number(r[f]) || 0)); cur.n++; m.set(k, cur);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([, v]) => ({ ...v, sums: v.sums.map(round) }));
  }, [rows, rep, opts, ent, lang]);
  if (!rep || !ent) return null;
  const heads = rep.sumFields.map((f) => l(ent.fields.find((x) => x.key === f)!.label));
  const totals = rep.sumFields.map((_, i) => round(table.reduce((s, r) => s + r.sums[i], 0)));
  const csv = () => {
    const lines = [[t('period'), t('count'), ...heads], ...table.map((r) => [r.label, r.n, ...r.sums]), [t('totalRow'), table.reduce((s, r) => s + r.n, 0), ...totals]];
    const blob = new Blob(['\ufeff' + lines.map((x) => x.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${rep.key}.csv`; a.click();
  };
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center gap-2"><h1 className="me-auto text-xl font-semibold">{t('reports')}</h1>
        <Select className="w-auto" value={key} onChange={(e) => setKey(e.target.value)}>{reports.map((r) => <option key={r.key} value={r.key}>{l(r.label)}</option>)}</Select>
        <Button variant="outline" onClick={csv}><Download size={16} /> {t('exportCsv')}</Button></div>
      <Card className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b bg-muted"><th className="px-3 py-2.5 text-start">{t('period')}</th><th className="px-3 text-end">{t('count')}</th>{heads.map((h) => <th key={h} className="px-3 text-end">{h}</th>)}</tr></thead>
        <tbody>{table.map((r, i) => <tr key={i} className="border-b"><td className="px-3 py-2.5">{r.label || '—'}</td><td className="px-3 text-end" dir="ltr">{r.n}</td>{r.sums.map((s, j) => <td key={j} className="px-3 text-end">{money(s)}</td>)}</tr>)}</tbody>
        <tfoot><tr className="bg-muted font-semibold"><td className="px-3 py-2.5">{t('totalRow')}</td><td className="px-3 text-end" dir="ltr">{table.reduce((s, r) => s + r.n, 0)}</td>{totals.map((s, j) => <td key={j} className="px-3 text-end">{money(s)}</td>)}</tr></tfoot></table></Card>
    </div>
  );
}
