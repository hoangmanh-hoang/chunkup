import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

// Khoá công khai cố định ID extension = ikpcgkhjmkpfhakbdhpmcbnohckobdnp
// (khoá bí mật nằm ở .keys/chunkup-extension.pem — KHÔNG commit, chỉ cần khi đóng gói .crx)
// Vì sao cần: nếu ID đổi (đổi thư mục, cài lại) thì IndexedDB của extension coi như mất.
const CHUNKUP_PUBLIC_KEY =
  'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAujnNwwZbAymZsXxsWMwqjiIzyh9fDKzzwhALKJD2UZEInhPFS2Iv4E2kPblFI99fgEUnCdNap9cNjjEywmCM2VwPrZbh2ewZbEnCEtJN9rkqMr18XquEvdSVDPvCYjOtrE+i8pzXccz1p1P81S9PIvu+fBzU+5kc/PMsZU+W34g1zt+A7s7IPP0mRHYKbVbux3qudONBmmopZpan+5yzN12eCfgrIABHAnaGtEXgGfqM2KzSoKTCHBkcQfq/srCGs5Up4u8brCu/bsZy9l7Q2JvGmhz9a3JTd3S5lW/mFfa7XbTefh6coqIHgIdKr9M3LxYkQE0nJgKucS2alzbpxwIDAQAB';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: 'ChunkUp — học cụm từ, nhớ như in',
    short_name: 'ChunkUp',
    description:
      'Học tiếng Anh theo cụm, ôn tập ngắt quãng (FSRS) đến khi nhớ như in; tra từ, nghe giọng trầm chậm và nhại theo.',
    key: CHUNKUP_PUBLIC_KEY,
    minimum_chrome_version: '116', // cần cho chrome.sidePanel.open()
    permissions: ['storage', 'unlimitedStorage', 'sidePanel', 'contextMenus', 'alarms', 'notifications'],
    action: { default_title: 'ChunkUp' },
    // Phím tắt tra phần đang bôi đen (đổi ở edge://extensions/shortcuts). Không phải quyền mới.
    commands: {
      'lookup-selection': {
        suggested_key: { default: 'Alt+Q' },
        description: 'Tra phần đang bôi đen bằng ChunkUp',
      },
    },
  },
});
