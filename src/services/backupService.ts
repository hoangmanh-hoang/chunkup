// Bản gắn sẵn DB của app cho màn Dữ liệu & sao lưu — component gọi các hàm này, không gọi Dexie trực tiếp.
import { checkIntegrity } from '../core/backup/integrity';
import { makeAutoBackup } from '../data/autoBackup';
import { backupFileName, exportAll, importAll, mergeAll, replaceAll } from '../data/backup';
import { db } from '../data/db';
import { makeSync } from '../data/sync';
import { wrapDir } from './backupDir';
import { isPwa } from './platform';

export const autoBackup = makeAutoBackup(db, wrapDir);

/** Tải một chuỗi về máy bằng thẻ <a download>: không cần quyền "downloads" */
export function downloadText(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const backupService = {
  /** Xuất file thủ công; cũng tính là đã sao lưu tuần này */
  async download(now: Date): Promise<string> {
    const name = backupFileName(now);
    downloadText(name, JSON.stringify(await exportAll(db, now)));
    await autoBackup.markDownloaded(now);
    return name;
  },
  async integrity() {
    const [notes, cards, reviewLogs] = await db.transaction('r', [db.notes, db.cards, db.reviewLogs], () =>
      Promise.all([db.notes.toArray(), db.cards.toArray(), db.reviewLogs.toArray()]),
    );
    return checkIntegrity({ notes, cards, reviewLogs });
  },
  /** Máy trống thì nhập thẳng; có dữ liệu thì Gộp */
  async merge(data: unknown) {
    const used = (await db.notes.count()) + (await db.reviewLogs.count());
    if (used === 0) {
      const r = await importAll(db, data);
      return { notes: r.notes, cards: r.cards, reviewLogs: r.reviewLogs };
    }
    return mergeAll(db, data);
  },
  /** Thay thế: bản an toàn vào thư mục sao lưu nếu có, không thì tải về máy */
  async replace(data: unknown, now: Date): Promise<{ notes: number; reviewLogs: number; safety: string }> {
    let safetyName = '';
    const r = await replaceAll(db, data, now, async (safety) => {
      safetyName =
        (await autoBackup.saveSafety(safety, now)) ??
        (() => {
          const name = backupFileName(now).replace('chunkup-backup-', 'chunkup-safety-');
          downloadText(name, JSON.stringify(safety));
          return name;
        })();
    });
    return { notes: r.notes, reviewLogs: r.reviewLogs, safety: safetyName };
  },
};

/** Đồng bộ máy tính ↔ điện thoại qua thư mục OneDrive (GĐ 11d) */
export const syncService = makeSync(db, isPwa() ? 'phone' : 'pc', wrapDir);

/**
 * Gửi file đồng bộ đi: điện thoại mở bảng Chia sẻ (chọn OneDrive), máy không chia sẻ được thì tải về.
 * Trả 'shared' | 'downloaded'.
 */
export async function shareOrDownload(name: string, text: string): Promise<'shared' | 'downloaded'> {
  const file = new File([text], name, { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    await nav.share({ files: [file], title: name });
    return 'shared';
  }
  downloadText(name, text);
  return 'downloaded';
}
