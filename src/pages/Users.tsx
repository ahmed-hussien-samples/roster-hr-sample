import { useEffect, useState } from 'react';
import { config } from '../../app.config.ts';
import { api } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { Button, Card, Input, Label, Modal, Select, Badge } from '../components/ui/index.tsx';

export function UsersPage() {
  const { t, l, lang } = useI18n();
  const [users, setUsers] = useState<any[]>([]); const [open, setOpen] = useState(false); const [err, setErr] = useState('');
  const [f, setF] = useState({ name: '', email: '', role: config.roles[config.roles.length - 1].key, password: '' });
  const load = () => api('/users').then(setUsers);
  useEffect(() => { load(); }, []);
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-center"><h1 className="me-auto text-xl font-semibold">{t('users')}</h1><Button onClick={() => setOpen(true)}>{t('newUser')}</Button></div>
      <Card className="divide-y">{users.map((u) => (
        <div key={u.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
          <div className="min-w-0 flex-1"><div className="font-medium">{u.name}</div><div className="text-muted-foreground" dir="ltr">{u.email}</div></div>
          <Select className="w-auto" value={u.role} onChange={async (e) => { try { await api(`/users/${u.id}`, { method: 'PUT', body: { role: e.target.value } }); } catch (x: any) { alert(x.message); } load(); }}>
            {config.roles.map((r) => <option key={r.key} value={r.key}>{r.label[lang]}</option>)}</Select>
          <Button variant="outline" size="sm" onClick={async () => { try { await api(`/users/${u.id}`, { method: 'PUT', body: { active: !u.active } }); } catch (x: any) { alert(x.message); } load(); }}>
            {u.active ? <Badge tone="green">{t('active')}</Badge> : <Badge>—</Badge>}</Button>
        </div>))}</Card>
      <Modal open={open} onClose={() => setOpen(false)} title={t('newUser')}>
        <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); setErr(''); try { await api('/users', { method: 'POST', body: f }); setOpen(false); setF({ ...f, name: '', email: '', password: '' }); load(); } catch (x: any) { setErr(x.message); } }}>
          <div><Label>{t('name')}</Label><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><Label>{t('email')}</Label><Input type="email" required dir="ltr" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div><Label>{t('role')}</Label><Select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{config.roles.map((r) => <option key={r.key} value={r.key}>{l(r.label)}</option>)}</Select></div>
          <div><Label>{t('password')}</Label><Input type="password" required minLength={8} dir="ltr" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
          {err && <p className="text-sm text-danger">{err}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button><Button>{t('save')}</Button></div>
        </form>
      </Modal>
    </div>
  );
}
