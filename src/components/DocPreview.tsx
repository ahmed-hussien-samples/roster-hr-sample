import { Printer } from 'lucide-react';
import type { Entity } from '../../shared/types.ts';
import { config } from '../../app.config.ts';
import { useI18n } from '../lib/i18n.tsx';
import { useOptions, type Row } from '../lib/data.ts';
import { Button } from './ui/index.tsx';

export function DocPreview({ entity, row }: { entity: Entity; row: Row }) {
  const { t, l, money, date } = useI18n();
  const p = entity.printable!;
  const partyField = entity.fields.find((f) => f.key === p.partyField);
  const parties = useOptions(partyField?.ref);
  const party = parties.find((x) => Number(x.id) === Number(row[p.partyField!]))?.title ?? '';
  const itemsField = entity.fields.find((f) => f.type === 'items');
  const items: any[] = itemsField ? row[itemsField.key] || [] : [];
  const numbers = entity.fields.filter((f) => f.computed && f.type === 'money');
  return (
    <div>
      <div className="print-area mx-auto max-w-2xl rounded-md border bg-white p-6 text-black">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3"><img src={config.brand.logo} alt="" className="h-12 w-12" /><div><div className="font-semibold">{l(config.brand.name)}</div><div className="text-xs text-gray-600">{l(config.brand.tagline)}</div></div></div>
          <div className="text-end"><div className="text-xl font-semibold">{l(p.title)}</div>{p.numberField && <div className="text-sm" dir="ltr">{row[p.numberField]}</div>}{p.dateField && <div className="text-sm text-gray-600">{date(row[p.dateField])}</div>}</div>
        </div>
        {party && <div className="mt-5 text-sm"><span className="text-gray-600">{partyField && l(partyField.label)}: </span><b>{party}</b></div>}
        <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
          {entity.fields.filter((f) => ['text', 'phone', 'select'].includes(f.type) && f.key !== p.numberField && row[f.key]).map((f) => (
            <div key={f.key}><dt className="inline text-gray-600">{l(f.label)}: </dt><dd className="inline" dir={f.type === 'phone' ? 'ltr' : undefined}>{f.type === 'select' ? l(f.options?.find((o) => o.value === row[f.key])?.label) : row[f.key]}</dd></div>))}
        </dl>
        <table className="mt-5 w-full text-sm">
          <thead><tr className="border-b-2 border-black text-start"><th className="py-2 text-start">{t('desc')}</th><th className="text-end">{t('qty')}</th><th className="text-end">{t('price')}</th><th className="text-end">{t('total')}</th></tr></thead>
          <tbody>{items.map((i, k) => <tr key={k} className="border-b border-gray-300"><td className="py-2">{i.desc}</td><td className="text-end" dir="ltr">{i.qty}</td><td className="text-end">{money(i.price)}</td><td className="text-end">{money(i.qty * i.price)}</td></tr>)}</tbody>
        </table>
        <div className="mt-4 ms-auto w-64 space-y-1 text-sm">
          {numbers.map((f, idx) => <div key={f.key} className={'flex justify-between ' + (idx === numbers.length - 1 ? 'border-t-2 border-black pt-1 font-semibold' : '')}><span>{l(f.label)}</span><span>{money(row[f.key])}</span></div>)}
        </div>
      </div>
      <div className="no-print mt-4 flex justify-end"><Button onClick={() => window.print()}><Printer size={16} /> {t('print')}</Button></div>
    </div>
  );
}
