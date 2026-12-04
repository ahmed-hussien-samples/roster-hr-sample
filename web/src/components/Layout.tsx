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

// Roster shell: white top bar with pill tabs.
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
  const tab = (i: (typeof items)[number], mobile = false) => (
    <NavLink key={i.to} to={i.to} end={i.to === '/'} onClick={() => setOpen(false)}
      className={({ isActive }) => cn('flex items-center gap-2 text-sm', mobile ? 'rounded-md px-3 py-3' : 'h-9 rounded-full px-3.5', isActive ? (mobile ? 'bg-primary text-primary-foreground font-medium' : 'font-semibold bg-primary text-primary-foreground') : (mobile ? '' : 'text-foreground/70 hover:bg-muted'))}>
      <i.icon size={16} /> {i.label}
    </NavLink>);
  return (
    <div className="flex h-full flex-col">
      {sample && (
        <div className="no-print flex items-center justify-between gap-2 bg-amber-400 px-4 py-1.5 text-center text-xs font-medium text-black sm:text-sm" role="status">
          <span className="flex-1">{t('sample')}</span>
          {user?.role === 'admin' && <button className="underline cursor-pointer" onClick={async () => { await api('/admin/reset-sample', { method: 'POST' }); location.reload(); }}>{t('resetSample')}</button>}
        </div>)}
      <header className="no-print relative z-20 flex h-16 shrink-0 items-center gap-3 border-b bg-card px-3 sm:px-6">
        <Button variant="ghost" size="icon" className=" md:hidden" aria-label={t('menu')} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</Button>
        <div className="flex items-center gap-2 pe-3"><img src={mode === "dark" ? config.brand.logoDark : config.brand.logo} alt="" className="h-8 w-8" /><span className="whitespace-nowrap text-lg font-extrabold tracking-tight">{l(config.brand.name)}</span></div>
        <nav className="hidden items-center gap-1 md:flex">{items.map((i) => tab(i))}</nav>
        <div className="flex-1" />
        <span className="hidden truncate text-xs text-muted-foreground lg:block">{user?.name} · {config.roles.find((r) => r.key === user?.role)?.label[lang]}</span>
        {config.languages.enabled.length > 1 && <Button variant="ghost" size="sm" className="" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} aria-label={t('language')}>{lang === 'en' ? 'العربية' : 'English'}</Button>}
        <Button variant="ghost" size="icon" className="" aria-label={t('theme')} onClick={toggle}>{mode === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</Button>
        <Button variant="ghost" size="icon" className="" aria-label={t('signOut')} onClick={logout}><LogOut size={18} className="rtl:rotate-180" /></Button>
        {open && <nav className="absolute inset-x-0 top-16 flex flex-col gap-1 border-b bg-card p-3 shadow-lg md:hidden">{items.map((i) => tab(i, true))}</nav>}
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-6"><div className="mx-auto max-w-7xl">{children}</div></main>
    </div>
  );
}
