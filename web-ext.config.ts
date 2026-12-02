import { defineWebExtConfig } from 'wxt';

// Cấu hình trình duyệt khi chạy "npm run dev" (chế độ phát triển, tự nạp lại khi sửa code)
export default defineWebExtConfig({
  // Đường dẫn Edge trên máy Windows của chủ dự án
  binaries: {
    edge: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  },
  // Giữ profile dev (IndexedDB, đăng nhập) giữa các lần chạy, nằm trong .wxt/ (đã gitignore)
  chromiumArgs: ['--user-data-dir=./.wxt/edge-data'],
  startUrls: ['https://en.wikipedia.org/wiki/Spaced_repetition'],
});
