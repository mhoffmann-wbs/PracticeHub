import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './i18n';
import './ui/tokens.css';
import './ui/base.css';
import { App } from './app/App';
import { applyTheme, storedTheme } from './ui/theme';

applyTheme(storedTheme());

const root = document.getElementById('root');
if (!root) throw new Error('#root is missing from index.html');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
