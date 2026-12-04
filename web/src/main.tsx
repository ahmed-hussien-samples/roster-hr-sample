import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import './index.css';
import { App } from './App.tsx';
import { I18nProvider } from './lib/i18n.tsx';
import { ThemeProvider } from './lib/theme.tsx';
import { AuthProvider } from './lib/auth.tsx';
createRoot(document.getElementById('root')!).render(
  <StrictMode><HashRouter><ThemeProvider><I18nProvider><AuthProvider><App /></AuthProvider></I18nProvider></ThemeProvider></HashRouter></StrictMode>);
