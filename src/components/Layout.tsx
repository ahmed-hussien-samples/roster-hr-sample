import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Menu, Moon, Sun, LogOut, BarChart3, Users, X, FileText } from 'lucide-react';
import { config } from '../../app.config.ts';
import type { Entity } from '../../shared/types.ts';
import { useI18n } from '../lib/i18n.tsx';
import { useTheme } from '../lib/theme.tsx';
import { useAuth } from '../lib/auth.tsx';
import { icons } from '../lib/icons.ts';
import { Button } from './ui/index.tsx';
import { cn } from '../lib/utils.ts';
import { api } from '../lib/api.ts';

export function Layout({ children, entities, sample }: { children: ReactNode; entities: Entity[]; sample: boolean }) {
  const { t, l, lang, setLang } = useI18n();
  const { mode, toggle } = useTheme();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const items: { to: string; label: string; icon: any }[] = [];
  for (const n of config.nav) {
    if (n.page === 'dashboard') items.push({ to: '/', label: t('dashboard'), icon: LayoutDashboard });
    else if (n.page === 'reports' && config.reports.length && config.modules[n.module ?? 'reports'] !== false) items.push({ to: '/reports', label: t('reports'), icon: BarChart3 });
    else if (n.page === 'users' && user?.role === 'admin') items.push({ to: '/users', label: t('users'), icon: Users });
    else if (n.entity) { const e = entities.find((x) => x.key === n.entity); if (e) items.push({ to: '/' + e.key, label: l(e.label.plural), icon: icons[e.icon] || FileText }); }
  }
  const nav = (
    <nav className="flex flex-col gap-1 p-3">
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} end={i.to === '/'} onClick={() => setOpen(false)}
          className={({ isActive }) => cn('flex items-center gap-3 rounded-md px-3 py-2.5 text-sm', isActive ? 'bg-primary text-primary-foreground font-medium' : 'hover:bg-black/10 dark:hover:bg-white/10')}>
          <i.icon size={18} /> {i.label}
        </NavLink>))}
    </nav>
  );
  const brand = (
    <div className="flex items-center gap-3 p-4">
      <img src={config.brand.logoDark} alt="" className="h-9 w-9" />
      <div className="min-w-0"><div className="truncate font-semibold leading-tight">{l(config.brand.name)}</div><div className="truncate text-xs opacity-70">{l(config.brand.tagline)}</div></div>
    </div>
  );
  return (
    <div className="flex h-full flex-col">
      {sample && (
        <div className="no-print flex items-center justify-between gap-2 bg-amber-400 px-4 py-1.5 text-center text-xs font-medium text-black sm:text-sm" role="status">
          <span className="flex-1">{t('sample')}</span>
          {user?.role === 'admin' && <button className="underline cursor-pointer" onClick={async () => { await api('/admin/reset-sample', { method: 'POST' }); location.reload(); }}>{t('resetSample')}</button>}
        </div>)}
      <div className="flex min-h-0 flex-1">
        <aside className="no-print hidden w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">{brand}<div className="flex-1 overflow-y-auto">{nav}</div></aside>
        {open && (<div className="fixed inset-0 z-30 md:hidden" onClick={() => setOpen(false)}><div className="absolute inset-0 bg-black/50" />
          <aside className="absolute inset-y-0 start-0 flex w-72 max-w-[85vw] flex-col bg-sidebar text-sidebar-foreground" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pe-2">{brand}<button aria-label="close" onClick={() => setOpen(false)} className="p-2"><X /></button></div>{nav}</aside></div>)}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="no-print flex h-14 shrink-0 items-center gap-2 border-b bg-card px-3 sm:px-5">
            <Button variant="ghost" size="icon" className="md:hidden" aria-label={t('menu')} onClick={() => setOpen(true)}><Menu /></Button>
            <div className="flex-1 truncate text-sm text-muted-foreground">{user?.name} · {config.roles.find((r) => r.key === user?.role)?.label[lang]}</div>
            {config.languages.enabled.length > 1 && <Button variant="outline" size="sm" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} aria-label={t('language')}>{lang === 'en' ? 'العربية' : 'English'}</Button>}
            <Button variant="ghost" size="icon" aria-label={t('theme')} onClick={toggle}>{mode === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</Button>
            <Button variant="ghost" size="icon" aria-label={t('signOut')} onClick={logout}><LogOut size={18} className="rtl:rotate-180" /></Button>
          </header>
          <main className="flex-1 overflow-y-auto p-3 sm:p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
