import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import './index.css';
import { initBackend } from './backend-entry';
import { App } from './App.tsx';
import { I18nProvider } from './lib/i18n.tsx';
import { ThemeProvider } from './lib/theme.tsx';
import { AuthProvider } from './lib/auth.tsx';
initBackend().then(() => createRoot(document.getElementById('root')!).render(
  <StrictMode><HashRouter><ThemeProvider><I18nProvider><AuthProvider><App /></AuthProvider></I18nProvider></ThemeProvider></HashRouter></StrictMode>));
