// Bản điện thoại (PWA, docs/08 GĐ 11d): chạy đúng app như trong extension, thay API extension bằng
// browser-shim.ts. Dữ liệu nằm trong IndexedDB của trình duyệt điện thoại; đồng bộ với máy tính qua file.
import '../entrypoints/app/main';

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('[ChunkUp] không đăng ký được service worker', e));
}
