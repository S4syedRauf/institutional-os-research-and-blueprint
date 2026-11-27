/**
 * Application entry
 * -----------------
 *   CustomizerProvider  → live settings (theme, layout, language …)
 *   ThemeRoot           → MUI theme + RTL cache + CssBaseline + date pickers
 *   RouterProvider      → pages (see src/routes/Router.tsx)
 * Fonts are bundled offline with @fontsource (Plus Jakarta Sans 300–700).
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/plus-jakarta-sans/300.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import './i18n';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
