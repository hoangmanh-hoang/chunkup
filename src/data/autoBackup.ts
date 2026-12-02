// Tự sao lưu mỗi tuần vào thư mục người dùng chọn (docs/08 GĐ 6).
// Thư mục là một "cửa" trừu tượng để test được bằng thư mục giả; ở trình duyệt nó bọc FileSystemDirectoryHandle.
import { isBackupDue, pickToPrune } from '../core/backup/schedule';
import { type Backup, backupFileName, exportAll, LOCAL_ONLY_PREFIX } from './backup';
import type { ChunkUpDB } from './db';

export interface BackupDir {
  name: string;
  /** 'granted' thì ghi được ngay; 'prompt' cần người dùng bấm cho phép; 'denied' là bị chặn */
  permission(): Promise<PermissionState>;
  /** Phải gọi trong lúc người dùng vừa bấm nút (trình duyệt đòi cử chỉ người dùng) */
  requestPermission(): Promise<PermissionState>;
  list(): Promise<string[]>;
  write(name: string, text: string): Promise<void>;
  /** Đọc file; không có thì null */
  read(name: string): Promise<string | null>;
  remove(name: string): Promise<void>;
}

export const DIR_KEY = `${LOCAL_ONLY_PREFIX}backupDir`;
export const LAST_KEY = `${LOCAL_ONLY_PREFIX}lastBackupAt`;

export type BackupStatus =
  /** Chưa chọn thư mục: nhắc tải file thủ công khi đến hạn */
  | { kind: 'no-dir'; due: boolean; lastAt?: string }
  /** Đã chọn thư mục nhưng trình duyệt cần hỏi lại quyền ghi */
  | { kind: 'need-permission'; due: boolean; dirName: string; lastAt?: string }
  | { kind: 'ok'; due: boolean; dirName: string; lastAt?: string };

export async function getLocal<T>(db: ChunkUpDB, key: string): Promise<T | undefined> {
  return (await db.settings.get(key))?.value as T | undefined;
}
export async function setLocal(db: ChunkUpDB, key: string, value: unknown, now: Date): Promise<void> {
  const at = now.toISOString();
  const row = await db.settings.get(key);
  await db.settings.put({ key, value, createdAt: row?.createdAt ?? at, updatedAt: at });
}

export const makeAutoBackup = (db: ChunkUpDB, wrap: (raw: unknown) => BackupDir | undefined) => {
  const dir = async () => wrap(await getLocal(db, DIR_KEY));

  return {
    /** Lưu thư mục vừa chọn (handle được IndexedDB lưu nguyên, không qua JSON) */
    async setDir(raw: unknown, now: Date): Promise<void> {
      await setLocal(db, DIR_KEY, raw, now);
    },
    /** Xin lại quyền ghi (gọi trong cú bấm của người dùng) */
    async requestPermission(): Promise<PermissionState> {
      const d = await dir();
      return d ? d.requestPermission() : 'denied';
    },
    async clearDir(): Promise<void> {
      await db.settings.delete(DIR_KEY);
    },
    async status(now: Date): Promise<BackupStatus> {
      const lastAt = await getLocal<string>(db, LAST_KEY);
      const due = isBackupDue(lastAt, now);
      const d = await dir();
      if (!d) return { kind: 'no-dir', due, lastAt };
      const p = await d.permission();
      return { kind: p === 'granted' ? 'ok' : 'need-permission', due, dirName: d.name, lastAt };
    },
    /** Ghi một bản vào thư mục rồi dọn bớt bản cũ. Trả tên file. */
    async backupNow(now: Date): Promise<{ name: string; pruned: string[] }> {
      const d = await dir();
      if (!d) throw new Error('Chưa chọn thư mục sao lưu');
      if ((await d.permission()) !== 'granted') throw new Error('Chưa có quyền ghi vào thư mục sao lưu');
      const name = backupFileName(now);
      await d.write(name, JSON.stringify(await exportAll(db, now)));
      await setLocal(db, LAST_KEY, now.toISOString(), now);
      const pruned = pickToPrune(await d.list());
      for (const n of pruned) await d.remove(n);
      return { name, pruned };
    },
    /** Gọi khi mở app: đến hạn và có quyền thì sao lưu luôn, không thì để trang chủ nhắc */
    async runIfDue(now: Date): Promise<{ name: string } | null> {
      const s = await this.status(now);
      if (s.kind !== 'ok' || !s.due) return null;
      return this.backupNow(now);
    },
    /** Tải file thủ công (không có thư mục) cũng tính là đã sao lưu */
    async markDownloaded(now: Date): Promise<void> {
      await setLocal(db, LAST_KEY, now.toISOString(), now);
    },
    /** Bản an toàn trước khi Thay thế: ghi vào thư mục nếu được, trả về để bên gọi tải nếu không */
    async saveSafety(safety: Backup, now: Date): Promise<string | null> {
      const d = await dir();
      if (!d || (await d.permission()) !== 'granted') return null;
      const name = backupFileName(now).replace('chunkup-backup-', 'chunkup-safety-');
      await d.write(name, JSON.stringify(safety));
      return name;
    },
  };
};
