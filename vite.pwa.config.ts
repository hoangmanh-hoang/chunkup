// Build bản điện thoại (PWA): npm run build:pwa → .output/pwa (đưa lên GitHub Pages).
// Dùng chung toàn bộ app của extension; `wxt/browser` được thay bằng pwa/browser-shim.ts.
// Đường dẫn tương đối theo `root` (= thư mục pwa) để file này không cần kiểu của Node.
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import pkg from './package.json';

export default defineConfig({
  root: 'pwa',
  base: './',
  plugins: [react(), tailwindcss()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  resolve: { alias: { 'wxt/browser': '/browser-shim.ts' } },
  build: { outDir: '../.output/pwa', emptyOutDir: true, chunkSizeWarningLimit: 900 },
  server: { port: 5174 },
});
