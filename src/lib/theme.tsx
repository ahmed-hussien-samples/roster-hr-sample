import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { config } from '../../app.config.ts';
type Mode = 'light' | 'dark';
const C = createContext<{ mode: Mode; toggle: () => void }>(null as any);
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(() => (localStorage.getItem('roster.mode') as Mode) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  useEffect(() => {
    const r = document.documentElement;
    r.classList.toggle('dark', mode === 'dark');
    const vars = config.theme[mode];
    for (const [k, v] of Object.entries(vars)) r.style.setProperty('--' + k, v);
    localStorage.setItem('roster.mode', mode);
  }, [mode]);
  return <C.Provider value={{ mode, toggle: () => setMode(mode === 'dark' ? 'light' : 'dark') }}>{children}</C.Provider>;
}
export const useTheme = () => useContext(C);
