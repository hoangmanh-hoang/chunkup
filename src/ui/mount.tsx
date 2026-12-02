import { type ReactNode, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initLangSync } from './lang';
import './styles.css';
import { initTheme } from './theme';

/** Gắn một giao diện React vào thẻ <div id="root"> của trang (dùng chung cho mọi trang extension). */
export function mount(node: ReactNode): void {
  initLangSync();
  initTheme();
  const el = document.getElementById('root');
  if (!el) throw new Error('Thiếu <div id="root"> trong index.html');
  createRoot(el).render(<StrictMode>{node}</StrictMode>);
}
