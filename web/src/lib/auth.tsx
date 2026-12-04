import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, hasToken, setToken } from './api.ts';
export interface User { id: number; name: string; email: string; role: string }
const C = createContext<{ user: User | null; login: (e: string, p: string) => Promise<void>; logout: () => void; loading: boolean }>(null as any);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(hasToken());
  useEffect(() => { if (hasToken()) api<User>('/me').then(setUser).catch(() => setToken('')).finally(() => setLoading(false)); }, []);
  const login = async (email: string, password: string) => { const r = await api('/login', { method: 'POST', body: { email, password } }); setToken(r.token); setUser(r.user); };
  const logout = () => { setToken(''); setUser(null); };
  return <C.Provider value={{ user, login, logout, loading }}>{children}</C.Provider>;
}
export const useAuth = () => useContext(C);
