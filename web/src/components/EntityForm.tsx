import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Entity, Field } from '../../shared/types.ts';
import { applyComputed, itemsTotal } from '../../shared/compute.ts';
import { useI18n } from '../lib/i18n.tsx';
import { useOptions, type Row } from '../lib/data.ts';
import { Button, Input, Label, Select, Textarea } from './ui/index.tsx';

function RefSelect({ f, value, onChange, disabled }: { f: Field; value: any; onChange: (v: any) => void; disabled?: boolean }) {
  const { t } = useI18n();
  const opts = useOptions(f.ref);
  return (
    <Select value={value ?? ''} disabled={disabled} required={f.required} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}>
      <option value="">{t('select')}</option>
      {opts.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
    </Select>
  );
}
function ItemsEditor({ value, onChange, disabled }: { value: any[]; onChange: (v: any[]) => void; disabled?: boolean }) {
  const { t, money } = useI18n();
  const items = value || [];
  const set = (i: number, k: string, v: any) => onChange(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="grid grid-cols-[1fr_4.5rem_6rem_2.25rem] items-center gap-2">
          <Input placeholder={t('desc')} aria-label={t('desc')} value={it.desc ?? ''} disabled={disabled} onChange={(e) => set(i, 'desc', e.target.value)} />
          <Input type="number" min="0" step="any" aria-label={t('qty')} value={it.qty ?? ''} disabled={disabled} onChange={(e) => set(i, 'qty', e.target.value)} dir="ltr" />
          <Input type="number" min="0" step="any" aria-label={t('price')} value={it.price ?? ''} disabled={disabled} onChange={(e) => set(i, 'price', e.target.value)} dir="ltr" />
          <Button type="button" variant="ghost" size="icon" className="h-9 w-9" disabled={disabled} aria-label={t('delete')} onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 size={16} /></Button>
        </div>))}
      {!disabled && <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, { desc: '', qty: 1, price: 0 }])}><Plus size={14} /> {t('addItem')}</Button>}
      <div className="text-end text-sm font-medium">{t('total')}: {money(itemsTotal(items))}</div>
    </div>
  );
}
export function EntityForm({ entity, initial, onSubmit, onCancel, readOnly }: { entity: Entity; initial: Row | null; onSubmit: (v: Row) => Promise<void>; onCancel: () => void; readOnly?: boolean }) {
  const { t, l, money } = useI18n();
  const defaults = useMemo(() => {
    const d: Row = {};
    for (const f of entity.fields) d[f.key] = f.default !== undefined ? f.default : f.type === 'items' ? [] : f.type === 'bool' ? false : '';
    return d;
  }, [entity]);
  const [v, setV] = useState<Row>({ ...defaults, ...(initial || {}) });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => setV({ ...defaults, ...(initial || {}) }), [initial, defaults]);
  const shown = applyComputed(entity, v);
  const set = (k: string, val: any) => setV((p) => ({ ...p, [k]: val }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await onSubmit(v); } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {entity.fields.map((f) => {
          const wide = f.type === 'textarea' || f.type === 'items';
          const ro = readOnly || f.readonly;
          return (
            <div key={f.key} className={wide ? 'sm:col-span-2' : ''}>
              <Label>{l(f.label)}{f.required && ' *'}</Label>
              {f.computed ? <div className="flex h-10 items-center rounded-md border bg-muted px-3 text-sm" dir="ltr">{f.type === 'money' ? money(shown[f.key]) : shown[f.key]}</div>
                : f.type === 'textarea' ? <Textarea value={v[f.key] ?? ''} disabled={ro} onChange={(e) => set(f.key, e.target.value)} />
                : f.type === 'select' ? (
                  <Select value={v[f.key] ?? ''} disabled={ro} required={f.required} onChange={(e) => set(f.key, e.target.value)}>
                    <option value="">{t('select')}</option>
                    {f.options!.map((o) => <option key={o.value} value={o.value}>{l(o.label)}</option>)}
                  </Select>)
                : f.type === 'ref' ? <RefSelect f={f} value={v[f.key]} disabled={ro} onChange={(x) => set(f.key, x)} />
                : f.type === 'items' ? <ItemsEditor value={v[f.key]} disabled={ro} onChange={(x) => set(f.key, x)} />
                : f.type === 'bool' ? <label className="flex h-10 items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={!!v[f.key]} disabled={ro} onChange={(e) => set(f.key, e.target.checked)} /> {t('yes')}</label>
                : <Input type={f.type === 'number' || f.type === 'money' ? 'number' : f.type === 'date' ? 'date' : f.type === 'email' ? 'email' : f.type === 'phone' ? 'tel' : 'text'}
                    step={f.type === 'money' ? '0.01' : f.type === 'number' ? 'any' : undefined} required={f.required} disabled={ro}
                    dir={['phone', 'email', 'number', 'money', 'date'].includes(f.type) ? 'ltr' : undefined}
                    value={v[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} />}
            </div>);
        })}
      </div>
      {err && <p className="text-sm text-danger" role="alert">{err}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>{t('cancel')}</Button>
        {!readOnly && <Button disabled={busy}>{t('save')}</Button>}
      </div>
    </form>
  );
}
