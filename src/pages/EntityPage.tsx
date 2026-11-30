import { useMemo, useState } from 'react';
import { Eye, MessageCircle, Pencil, Plus, Trash2, LayoutGrid, List } from 'lucide-react';
import { config } from '../../app.config.ts';
import type { Entity, Field } from '../../shared/types.ts';
import { api } from '../lib/api.ts';
import { useAuth } from '../lib/auth.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useOptions, useRows, type Row } from '../lib/data.ts';
import { Badge, Button, Card, Input, Modal, Select } from '../components/ui/index.tsx';
import { EntityForm } from '../components/EntityForm.tsx';
import { DocPreview } from '../components/DocPreview.tsx';

function waLink(phone: string, text: string) {
  const digits = (phone || '').replace(/[^\d]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
function Cell({ f, row, refs }: { f: Field; row: Row; refs: Record<string, { id: number; title: string }[]> }) {
  const { l, money, date, t } = useI18n();
  const v = row[f.key];
  if (v === null || v === undefined || v === '') return <span className="text-muted-foreground">—</span>;
  if (f.type === 'select') { const o = f.options?.find((x) => x.value === v); return <Badge tone={o?.tone}>{o ? l(o.label) : v}</Badge>; }
  if (f.type === 'money') return <span>{money(v)}</span>;
  if (f.type === 'date') return <span>{date(v)}</span>;
  if (f.type === 'bool') return <span>{v ? t('yes') : t('no')}</span>;
  if (f.type === 'ref') return <span>{refs[f.key]?.find((o) => Number(o.id) === Number(v))?.title ?? v}</span>;
  if (f.type === 'phone' || f.type === 'number' || f.type === 'email') return <span dir="ltr">{v}</span>;
  if (f.type === 'items') return <span>{(v as any[]).length}</span>;
  return <span>{String(v)}</span>;
}
function RefLoader({ entity, children }: { entity: Entity; children: (refs: Record<string, { id: number; title: string }[]>) => React.ReactNode }) {
  const refFields = entity.fields.filter((f) => f.type === 'ref');
  // hooks in fixed order: a base has at most 4 ref fields per entity
  const a = useOptions(refFields[0]?.ref); const b = useOptions(refFields[1]?.ref); const c = useOptions(refFields[2]?.ref); const d = useOptions(refFields[3]?.ref);
  const refs: Record<string, any> = {};
  [a, b, c, d].forEach((o, i) => { if (refFields[i]) refs[refFields[i].key] = o; });
  return <>{children(refs)}</>;
}
export function EntityPage({ entity }: { entity: Entity }) {
  const { t, l, lang } = useI18n();
  const { user } = useAuth();
  const { rows, error, reload } = useRows(entity.key);
  const canWrite = !!user && entity.roles.write.includes(user.role);
  const canDelete = !!user && (entity.roles.delete ?? entity.roles.write).includes(user.role);
  const [q, setQ] = useState(''); const [status, setStatus] = useState('');
  const [view, setView] = useState<'list' | 'board'>('list');
  const [editing, setEditing] = useState<Row | 'new' | null>(null);
  const [doc, setDoc] = useState<Row | null>(null);
  const statusField = entity.fields.find((f) => f.key === entity.statusField);
  const listFields = entity.fields.filter((f) => f.list);
  const phoneField = entity.fields.find((f) => f.type === 'phone');
  const filtered = useMemo(() => (rows || []).filter((r) => {
    if (status && r[entity.statusField!] !== status) return false;
    if (!q) return true;
    return JSON.stringify(Object.values(r)).toLowerCase().includes(q.toLowerCase());
  }), [rows, q, status, entity]);
  const save = async (v: Row) => {
    if (editing === 'new') await api(`/e/${entity.key}`, { method: 'POST', body: v });
    else await api(`/e/${entity.key}/${(editing as Row).id}`, { method: 'PUT', body: v });
    setEditing(null); reload();
  };
  const del = async (r: Row) => { if (confirm(t('confirmDelete'))) { await api(`/e/${entity.key}/${r.id}`, { method: 'DELETE' }); reload(); } };
  const wa = (r: Row) => waLink(r[phoneField!.key], (config.whatsappTemplate?.[lang] ?? '').replace('{name}', String(r[entity.titleField] ?? '')));
  const actions = (r: Row) => (
    <div className="flex items-center gap-1">
      {phoneField && r[phoneField.key] && <a href={wa(r)} target="_blank" rel="noreferrer" aria-label={t('whatsapp')} title={t('whatsapp')} className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted"><MessageCircle size={16} /></a>}
      {entity.printable && <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={t('preview')} onClick={() => setDoc(r)}><Eye size={16} /></Button>}
      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={t('edit')} onClick={() => setEditing(r)}><Pencil size={16} /></Button>
      {canDelete && <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={t('delete')} onClick={() => del(r)}><Trash2 size={16} /></Button>}
    </div>);
  return (
    <RefLoader entity={entity}>{(refs) => (
      <div className="mx-auto max-w-6xl">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <h1 className="me-auto text-xl font-semibold">{l(entity.label.plural)}</h1>
          {entity.board && <div className="flex rounded-md border">
            <Button variant={view === 'list' ? 'default' : 'ghost'} size="sm" aria-label={t('list')} onClick={() => setView('list')}><List size={16} /></Button>
            <Button variant={view === 'board' ? 'default' : 'ghost'} size="sm" aria-label={t('board')} onClick={() => setView('board')}><LayoutGrid size={16} /></Button></div>}
          {canWrite && <Button onClick={() => setEditing('new')}><Plus size={16} /> {t('add')}</Button>}
        </div>
        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
          <Input placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('search')} className="sm:max-w-xs" />
          {statusField && <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:max-w-48" aria-label={l(statusField.label)}>
            <option value="">{l(statusField.label)}: {t('all')}</option>{statusField.options!.map((o) => <option key={o.value} value={o.value}>{l(o.label)}</option>)}</Select>}
        </div>
        {error && <p className="mb-3 text-sm text-danger">{error}</p>}
        {rows && filtered.length === 0 && <Card className="p-8 text-center text-muted-foreground">{t('empty')}</Card>}
        {view === 'board' && statusField ? (
          <div className="flex gap-3 overflow-x-auto pb-3">
            {statusField.options!.map((o) => { const col = filtered.filter((r) => r[statusField.key] === o.value); return (
              <div key={o.value} className="w-64 shrink-0 rounded-lg bg-muted p-2">
                <div className="mb-2 flex items-center justify-between px-1 text-sm font-medium"><span>{l(o.label)}</span><Badge tone={o.tone}>{col.length}</Badge></div>
                <div className="space-y-2">{col.map((r) => (
                  <Card key={r.id} className="p-3 text-sm"><button className="w-full cursor-pointer text-start font-medium" onClick={() => setEditing(r)}>{r[entity.titleField]}</button>
                    <div className="mt-1 text-xs text-muted-foreground">{listFields.filter((f) => f.key !== entity.titleField && f.key !== entity.statusField).slice(0, 2).map((f) => <div key={f.key}><Cell f={f} row={r} refs={refs} /></div>)}</div>
                    <div className="mt-2">{actions(r)}</div></Card>))}</div></div>); })}
          </div>
        ) : rows && filtered.length > 0 && (<>
          <Card className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm"><thead><tr className="border-b bg-muted text-start">{listFields.map((f) => <th key={f.key} className="px-3 py-2.5 text-start font-medium">{l(f.label)}</th>)}<th /></tr></thead>
              <tbody>{filtered.map((r) => <tr key={r.id} className="border-b last:border-0 hover:bg-muted/50">{listFields.map((f) => <td key={f.key} className="px-3 py-2.5"><Cell f={f} row={r} refs={refs} /></td>)}<td className="px-2">{actions(r)}</td></tr>)}</tbody></table>
          </Card>
          <div className="space-y-3 md:hidden">{filtered.map((r) => (
            <Card key={r.id} className="p-3">
              <div className="mb-2 flex items-start justify-between gap-2"><div className="font-medium">{r[entity.titleField]}</div>{statusField && <Cell f={statusField} row={r} refs={refs} />}</div>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">{listFields.filter((f) => f.key !== entity.titleField && f.key !== entity.statusField).map((f) => <div key={f.key}><dt className="text-xs text-muted-foreground">{l(f.label)}</dt><dd><Cell f={f} row={r} refs={refs} /></dd></div>)}</dl>
              <div className="mt-2 flex justify-end">{actions(r)}</div></Card>))}</div></>)}
        <Modal open={!!editing} onClose={() => setEditing(null)} title={(editing === 'new' ? t('add') : t('edit')) + ' · ' + l(entity.label.singular)} wide>
          {editing && <EntityForm entity={entity} initial={editing === 'new' ? null : editing} onSubmit={save} onCancel={() => setEditing(null)} readOnly={!canWrite} />}
        </Modal>
        <Modal open={!!doc} onClose={() => setDoc(null)} title={l(entity.label.singular)} wide>{doc && entity.printable && <DocPreview entity={entity} row={doc} />}</Modal>
      </div>)}</RefLoader>
  );
}
