// Chủ đề nền: chỉ lưu trên máy này (khoá "local:" — không vào file sao lưu/đồng bộ), vì ảnh nền
// có thể nặng vài trăm KB và mỗi máy có thể muốn một nền khác.
import { LOCAL_ONLY_PREFIX } from './backup';
import type { ChunkUpDB } from './db';

export const THEME_KEY = `${LOCAL_ONLY_PREFIX}bgTheme`;
export const IMAGE_KEY = `${LOCAL_ONLY_PREFIX}bgImage`;

export function makeThemeStore(db: ChunkUpDB) {
  const put = async (key: string, value: unknown, now: Date) => {
    const at = now.toISOString();
    const old = await db.settings.get(key);
    await db.settings.put({ key, value, createdAt: old?.createdAt ?? at, updatedAt: at });
  };
  return {
    getConfig: async (): Promise<unknown> => (await db.settings.get(THEME_KEY))?.value,
    setConfig: (cfg: unknown, now: Date) => put(THEME_KEY, cfg, now),
    getImage: async (): Promise<Blob | null> => {
      const v = (await db.settings.get(IMAGE_KEY))?.value;
      return v instanceof Blob ? v : null;
    },
    setImage: (blob: Blob, now: Date) => put(IMAGE_KEY, blob, now),
    clearImage: () => db.settings.delete(IMAGE_KEY),
  };
}
