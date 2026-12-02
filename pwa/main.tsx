// Bản điện thoại (PWA, docs/08 GĐ 11d): chạy đúng app như trong extension, thay API extension bằng
// browser-shim.ts. Dữ liệu nằm trong IndexedDB của trình duyệt điện thoại; đồng bộ với máy tính qua file.
import '../entrypoints/app/main';
import { db } from '../src/data/db';
import { ensureLibrary } from '../src/data/seed';

// Điện thoại không có background như extension → tự nạp thư viện đóng gói (kể cả nghĩa tiếng Anh mới).
// Chỉ ghi khi nội dung đổi (so dấu vân tay); đồng bộ từ máy tính vẫn gộp tiến độ như cũ.
ensureLibrary(db, new Date()).catch((e) => console.warn('[ChunkUp] nạp thư viện lỗi', e));

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('[ChunkUp] không đăng ký được service worker', e));
}
