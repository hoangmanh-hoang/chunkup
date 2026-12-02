import { defineConfig } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

export default defineConfig({
  // WxtVitest: cấu hình alias + browser giả (fake-browser) giống lúc chạy extension
  plugins: [WxtVitest()],
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
