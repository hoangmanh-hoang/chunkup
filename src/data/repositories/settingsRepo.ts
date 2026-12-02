import { settingsSchema } from '../../core/schemas';
import { DEFAULT_SETTINGS, migrateSettings } from '../../core/settings';
import type { Settings } from '../../core/types';
import type { ChunkUpDB } from '../db';

const KEY = 'app';

export const makeSettingsRepo = (db: ChunkUpDB) => {
  /** Dữ liệu hỏng thì báo lỗi, không âm thầm quay về mặc định */
  async function get(): Promise<Settings> {
    const row = await db.settings.get(KEY);
    // Trải mặc định trước để bản lưu cũ vẫn chạy khi sau này thêm mục cài đặt mới
    // migrateSettings: bản lưu theo luật cũ (3 giờ nhắc) vẫn đọc được
    const stored = migrateSettings((row?.value ?? {}) as Record<string, unknown>);
    return settingsSchema.parse({ ...DEFAULT_SETTINGS, ...stored });
  }
  return {
    get,
    async update(patch: Partial<Settings>, now: Date): Promise<Settings> {
      return db.transaction('rw', db.settings, async () => {
        const value = settingsSchema.parse({ ...(await get()), ...patch });
        const at = now.toISOString();
        const old = await db.settings.get(KEY);
        await db.settings.put({ key: KEY, value, createdAt: old?.createdAt ?? at, updatedAt: at });
        return value;
      });
    },
  };
};
