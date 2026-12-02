// Đồng bộ máy tính ↔ điện thoại qua file (docs/08 GĐ 11d, chủ dự án chốt: qua OneDrive, không server).
// Mỗi máy ghi file của mình `chunkup-sync-<máy>.json` và đọc file của máy kia rồi Gộp
// (log gộp lại + chạy lại FSRS, xem backup.ts mergeAll). Ghi đè cùng tên nên OneDrive chỉ giữ 1 file/máy.
import { type BackupDir, getLocal, setLocal } from './autoBackup';
import { exportAll, importAll, LOCAL_ONLY_PREFIX, mergeAll } from './backup';
import type { ChunkUpDB } from './db';

export type Device = 'pc' | 'phone';
export const SYNC_DIR_KEY = `${LOCAL_ONLY_PREFIX}syncDir`;
export const SYNC_LAST_KEY = `${LOCAL_ONLY_PREFIX}lastSyncAt`;
export const syncFileName = (d: Device) => `chunkup-sync-${d}.json`;
export const otherDevice = (d: Device): Device => (d === 'pc' ? 'phone' : 'pc');

export interface SyncResult {
  /** null = chưa có file của máy kia */
  merged: { notes: number; cards: number; reviewLogs: number } | null;
  wrote: string;
}

export const makeSync = (db: ChunkUpDB, device: Device, wrap: (raw: unknown) => BackupDir | undefined) => {
  const dir = async () => wrap(await getLocal(db, SYNC_DIR_KEY));

  /** Máy trống (mới cài) thì nhập thẳng; có dữ liệu thì Gộp */
  async function mergeData(data: unknown) {
    const used = (await db.notes.count()) + (await db.reviewLogs.count());
    if (used === 0) {
      const r = await importAll(db, data);
      return { notes: r.notes, cards: r.cards, reviewLogs: r.reviewLogs };
    }
    return mergeAll(db, data);
  }

  return {
    device,
    mergeData,
    async exportText(now: Date) {
      return { name: syncFileName(device), text: JSON.stringify(await exportAll(db, now)) };
    },
    async setDir(raw: unknown, now: Date) {
      await setLocal(db, SYNC_DIR_KEY, raw, now);
    },
    async clearDir() {
      await db.settings.delete(SYNC_DIR_KEY);
    },
    async status() {
      const d = await dir();
      return {
        dirName: d?.name ?? null,
        permission: d ? await d.permission() : null,
        lastAt: (await getLocal<string>(db, SYNC_LAST_KEY)) ?? null,
      };
    },
    async requestPermission() {
      const d = await dir();
      return d ? d.requestPermission() : 'denied';
    },
    /** Đồng bộ qua thư mục đã chọn: đọc file máy kia → Gộp → ghi file máy này */
    async syncNow(now: Date): Promise<SyncResult> {
      const d = await dir();
      if (!d) throw new Error('Chưa chọn thư mục đồng bộ');
      if ((await d.permission()) !== 'granted') throw new Error('Cần cho phép ghi thư mục đồng bộ');
      const theirs = await d.read(syncFileName(otherDevice(device)));
      const merged = theirs ? await mergeData(JSON.parse(theirs)) : null;
      const mine = await this.exportText(now);
      await d.write(mine.name, mine.text);
      await setLocal(db, SYNC_LAST_KEY, now.toISOString(), now);
      return { merged, wrote: mine.name };
    },
    async markSynced(now: Date) {
      await setLocal(db, SYNC_LAST_KEY, now.toISOString(), now);
    },
  };
};
