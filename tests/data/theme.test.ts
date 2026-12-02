import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { exportAll } from '../../src/data/backup';
import { ChunkUpDB } from '../../src/data/db';
import { makeThemeStore } from '../../src/data/theme';
import { DEFAULT_THEME, parseConfig } from '../../src/ui/theme';

const now = new Date('2026-12-02T10:00:00Z');
let db: ChunkUpDB;
afterEach(async () => {
  db?.close();
  if (db) await db.delete();
});

describe('Chủ đề nền', () => {
  it('đọc cấu hình lỗi/thiếu thì về mặc định, kẹp giá trị ngoài khoảng', () => {
    expect(parseConfig(null)).toEqual(DEFAULT_THEME);
    expect(parseConfig({ id: 'xyz', dim: 5, blur: -3 })).toEqual({ id: 'floral', dim: 0.8, blur: 0 });
    expect(parseConfig({ id: 'hearts', dim: 0.2, blur: 10 })).toEqual({ id: 'hearts', dim: 0.2, blur: 10 });
  });

  it('lưu chủ đề + ảnh trên máy này, không lọt vào file sao lưu', async () => {
    db = new ChunkUpDB(`theme-${Math.random()}`);
    const store = makeThemeStore(db);
    await store.setConfig({ id: 'image', dim: 0.3, blur: 2 }, now);
    await store.setImage(new Blob(['x'], { type: 'image/jpeg' }), now);
    expect(await store.getConfig()).toEqual({ id: 'image', dim: 0.3, blur: 2 });
    expect(await store.getImage()).not.toBeNull();
    const backup = await exportAll(db, now);
    expect(JSON.stringify(backup)).not.toContain('bgTheme');
    expect(JSON.stringify(backup)).not.toContain('bgImage');
    await store.clearImage();
    expect(await store.getImage()).toBeNull();
  });
});
