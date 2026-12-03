// Bản điện thoại (PWA, docs/08 GĐ 11d): chạy đúng app như trong extension, thay API extension bằng
// browser-shim.ts. Dữ liệu nằm trong IndexedDB của trình duyệt điện thoại; đồng bộ với máy tính qua file.
import './share'; // phải đứng trước app: đổi URL trước khi router đọc hash
import '../entrypoints/app/main';
import { db } from '../src/data/db';

// Điện thoại không có background như extension → tự nạp thư viện đóng gói (kể cả nghĩa tiếng Anh mới).
// Chỉ ghi khi nội dung đổi (so dấu vân tay); đồng bộ từ máy tính vẫn gộp tiến độ như cũ.
// Nạp động: dữ liệu thư viện (~400 KB) thành file riêng, không làm chậm lần mở app đầu tiên.
import('../src/data/seed')
  .then((m) => m.ensureLibrary(db, new Date()))
  .catch((e) => console.warn('[ChunkUp] nạp thư viện lỗi', e));

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('[ChunkUp] không đăng ký được service worker', e));
}
