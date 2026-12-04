import { useEffect, useState, useCallback } from 'react';
import { Check, X } from 'lucide-react';
import type { Entity } from '../../shared/types.ts';
import { api } from '../lib/api.ts';
import { useAuth } from '../lib/auth.tsx';
import { useI18n } from '../lib/i18n.tsx';

type Row = Record<string, any>;
const COLOR: Record<string, string> = { present: '#15803d', late: '#d97706', absent: '#b91c1c', leave: '#2563eb' };
const LABEL: Record<string, [string, string]> = { present: ['Present', 'حاضر'], late: ['Late', 'متأخر'], absent: ['Absent', 'غائب'], leave: ['On leave', 'إجازة'] };
const DEPT: Record<string, [string, string]> = { ops: ['Operations', 'العمليات'], sales: ['Sales', 'المبيعات'], finance: ['Finance', 'المالية'], tech: ['Technology', 'التقنية'], support: ['Support', 'الدعم'] };
const iso = (d: Date) => d.toISOString().slice(0, 10);

// Team home: a week-at-a-glance attendance grid and a leave inbox where Approve/Reject are real server writes.
export function Dashboard({ entities }: { entities: Entity[] }) {
  const { lang } = useI18n();
  const { user } = useAuth();
  const ar = lang === 'ar';
  const [emps, setEmps] = useState<Row[] | null>(null);
  const [att, setAtt] = useState<Row[]>([]);
  const [leave, setLeave] = useState<Row[]>([]);
  const [busy, setBusy] = useState('');
  const canLeave = !!entities.find((e) => e.key === 'leave')?.roles.write.includes(user?.role ?? '');
  const load = useCallback(async () => {
    const [e, a, l] = await Promise.all([api<Row[]>('/e/employees'), api<Row[]>('/e/attendance'), api<Row[]>('/e/leave')]);
    setEmps(e); setAtt(a); setLeave(l);
  }, []);
  useEffect(() => { load().catch(() => setEmps([])); }, [load]);
  if (!emps) return null;
  const staff = emps.filter((e) => e.status !== 'left');
  const last = att.reduce((m, a) => (String(a.date).slice(0, 10) > m ? String(a.date).slice(0, 10) : m), '') || iso(new Date());
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(last + 'T12:00:00'); d.setDate(d.getDate() - (6 - i)); return d; });
  const cell = new Map(att.map((a) => [`${a.employee_id}|${String(a.date).slice(0, 10)}`, a.status]));
  const todayKey = last;
  const todayCount = (st: string) => staff.filter((e) => cell.get(`${e.id}|${todayKey}`) === st).length;
  const pending = leave.filter((l) => l.status === 'pending');
  const name = new Map(emps.map((e) => [e.id, e.name]));
  const depts = Object.entries(staff.reduce((m: Record<string, number>, e) => ((m[e.department] = (m[e.department] || 0) + 1), m), {}));
  const decide = async (l: Row, status: string) => { setBusy(String(l.id)); try { await api(`/e/leave/${l.id}`, { method: 'PUT', body: { status } }); await load(); } finally { setBusy(''); } };
  const dayFmt = new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-GB', { weekday: 'narrow', day: 'numeric' });
  const fmt = (d: string) => new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-GB', { day: '2-digit', month: 'short' }).format(new Date(d));
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="relative overflow-hidden rounded-2xl">
        <img src={import.meta.env.BASE_URL + 'img/office.jpg'} alt="" className="h-40 w-full object-cover sm:h-48" />
        <div className="absolute inset-0 flex flex-col justify-end p-5 text-white" style={{ background: 'rgba(15,23,42,0.55)' }}>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{ar ? 'الفريق هذا الأسبوع' : 'Your team this week'}</h1>
          <p className="text-sm text-white/85">{ar ? `${staff.length} موظفاً على رأس العمل · ${pending.length} طلبات إجازة معلقة` : `${staff.length} people on the roster · ${pending.length} leave requests waiting`}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(['present', 'late', 'absent', 'leave'] as const).map((k) => (
          <div key={k} className="rounded-xl border bg-card p-4" style={{ borderTop: `4px solid ${COLOR[k]}` }}>
            <div className="text-3xl font-extrabold tabular-nums">{todayCount(k)}</div><div className="text-xs text-muted-foreground">{LABEL[k][ar ? 1 : 0]} · {fmt(last)}</div>
          </div>))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="mb-3 font-bold">{ar ? 'الحضور، آخر ٧ أيام مسجلة' : 'Attendance, last 7 recorded days'}</h2>
          <div className="overflow-x-auto">
            <table className="w-full table-fixed border-separate border-spacing-y-1 text-xs">
              <thead><tr><th className="w-24 sm:w-40" />{days.map((d) => <th key={d.toISOString()} className="pb-1 text-center font-medium text-muted-foreground">{dayFmt.format(d)}</th>)}</tr></thead>
              <tbody>{staff.map((e) => (
                <tr key={e.id}><td className="truncate pe-2 text-xs font-medium sm:text-sm">{e.name}</td>
                  {days.map((d) => { const st = cell.get(`${e.id}|${iso(d)}`); return <td key={d.toISOString()} className="px-px sm:px-0.5"><div title={st ? LABEL[st]?.[ar ? 1 : 0] : '-'} className="mx-auto h-7 w-full rounded" style={{ background: st ? COLOR[st] : 'var(--muted)' }} /></td>; })}
                </tr>))}</tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">{Object.keys(COLOR).map((k) => <span key={k} className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: COLOR[k] }} />{LABEL[k][ar ? 1 : 0]}</span>)}<span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-muted" />{ar ? 'لا سجل' : 'No record'}</span></div>
        </section>
        <div className="space-y-6">
          <section className="rounded-2xl border bg-card p-4">
            <h2 className="mb-2 font-bold">{ar ? 'طلبات الإجازة' : 'Leave inbox'}</h2>
            {pending.length === 0 && <p className="py-4 text-sm text-muted-foreground">{ar ? 'لا توجد طلبات معلقة.' : 'Nothing waiting for you.'}</p>}
            <ul className="divide-y">{pending.map((l) => (
              <li key={l.id} className="py-3">
                <div className="flex items-baseline justify-between gap-2"><span className="text-sm font-semibold">{name.get(l.employee_id)}</span><span className="text-xs text-muted-foreground">{l.days} {ar ? 'يوم' : l.days == 1 ? 'day' : 'days'}</span></div>
                <div className="text-xs text-muted-foreground">{fmt(l.from_date)} - {fmt(l.to_date)} · {l.kind}</div>
                {canLeave && <div className="mt-2 flex gap-2">
                  <button disabled={busy === String(l.id)} onClick={() => decide(l, 'approved')} className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50"><Check size={14} />{ar ? 'موافقة' : 'Approve'}</button>
                  <button disabled={busy === String(l.id)} onClick={() => decide(l, 'rejected')} className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border px-3 text-xs font-semibold disabled:opacity-50"><X size={14} />{ar ? 'رفض' : 'Decline'}</button></div>}
              </li>))}</ul>
          </section>
          <section className="rounded-2xl border bg-card p-4">
            <h2 className="mb-2 font-bold">{ar ? 'الأقسام' : 'Departments'}</h2>
            <ul className="space-y-1.5">{depts.map(([k, n]) => <li key={k} className="flex justify-between text-sm"><span>{DEPT[k]?.[ar ? 1 : 0] ?? k}</span><span className="font-bold tabular-nums">{n}</span></li>)}</ul>
          </section>
        </div>
      </div>
    </div>
  );
}
