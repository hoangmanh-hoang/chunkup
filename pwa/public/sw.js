// Service worker của bản PWA: chạy offline. Trang chính lấy mạng trước (để có bản mới), tệp có mã băm
// trong tên (assets/…) lấy bộ nhớ trước vì không bao giờ đổi nội dung.
const CACHE = 'chunkup-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const isAsset = url.pathname.includes('/assets/') || url.pathname.includes('/icon/');
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (isAsset) {
        const hit = await cache.match(e.request);
        if (hit) return hit;
      }
      try {
        const res = await fetch(e.request);
        if (res.ok) cache.put(e.request, res.clone());
        return res;
      } catch {
        const hit = await cache.match(e.request, { ignoreSearch: true });
        if (hit) return hit;
        throw new Error('offline');
      }
    })(),
  );
});
