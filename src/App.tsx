import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { config } from '../app.config.ts';
import { entities } from '../schema.ts';
import { useAuth } from './lib/auth.tsx';
import { Layout } from './components/Layout.tsx';
import { Login } from './pages/Login.tsx';
import { Dashboard } from './pages/Dashboard.tsx';
import { EntityPage } from './pages/EntityPage.tsx';
import { Reports } from './pages/Reports.tsx';
import { UsersPage } from './pages/Users.tsx';
import { api } from './lib/api.ts';

export function App() {
  const { user, loading } = useAuth();
  const [sample, setSample] = useState(false);
  useEffect(() => { api('/public').then((p) => setSample(p.sample)).catch(() => {}); }, []);
  if (loading) return null;
  if (!user) return <Login />;
  const active = entities.filter((e) => config.modules[e.module] !== false && e.roles.read.includes(user.role));
  return (
    <Layout sample={config.sampleBanner && sample} entities={active}>
      <Routes>
        <Route path="/" element={<Dashboard entities={active} />} />
        {active.map((e) => <Route key={e.key} path={`/${e.key}`} element={<EntityPage key={e.key} entity={e} />} />)}
        <Route path="/reports" element={<Reports />} />
        {user.role === 'admin' && <Route path="/users" element={<UsersPage />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
