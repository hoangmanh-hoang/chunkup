// Thay cho `wxt/browser` khi build bản PWA: chỉ những API app dùng. Không có background: tin nhắn
// tra từ/lưu cụm chạy ngay trong trang (backend.ts); giờ nhắc thì không. storage.local = localStorage.
type Listener = (changes: Record<string, unknown>) => void;
const listeners = new Set<Listener>();
const KEY = (k: string) => `chunkup:${k}`;

export const IS_PWA = true;

export const browser = {
  runtime: {
    id: 'pwa',
    getURL: (path: string) => {
      // '/app.html#/x' → './#/x' (trang chính của PWA là index.html)
      const m = /^\/app\.html(.*)$/.exec(path);
      return m ? `./${m[1] ?? ''}` : `.${path}`;
    },
    getManifest: () => ({ version: __APP_VERSION__ }),
    // Tra từ / lưu cụm xử lý ngay trong trang (pwa/backend.ts, nạp khi dùng lần đầu)
    sendMessage: async (msg: unknown): Promise<unknown> => {
      const { handle } = await import('./backend');
      return handle(msg as Parameters<typeof handle>[0]);
    },
  },
  tabs: {
    create: async ({ url }: { url: string }) => {
      window.open(url, '_blank');
    },
  },
  storage: {
    local: {
      async get(key: string | null): Promise<Record<string, unknown>> {
        const out: Record<string, unknown> = {};
        const keys =
          key === null
            ? Object.keys(localStorage)
                .filter((k) => k.startsWith('chunkup:'))
                .map((k) => k.slice(8))
            : [key];
        for (const k of keys) {
          const v = localStorage.getItem(KEY(k));
          if (v !== null) out[k] = JSON.parse(v);
        }
        return out;
      },
      async set(items: Record<string, unknown>) {
        for (const [k, v] of Object.entries(items)) localStorage.setItem(KEY(k), JSON.stringify(v));
        for (const l of listeners) l(items);
      },
      async remove(keys: string | string[]) {
        for (const k of Array.isArray(keys) ? keys : [keys]) localStorage.removeItem(KEY(k));
      },
    },
    onChanged: {
      addListener: (l: Listener) => listeners.add(l),
      removeListener: (l: Listener) => listeners.delete(l),
    },
  },
};
