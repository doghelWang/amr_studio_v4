/** Browser entry point: applies the saved theme and language, then renders the app. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { applyTheme, useStore } from './store';
import './styles.css';

const { theme, lang } = useStore.getState();
applyTheme(theme);
document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
