import { z } from 'zod';
import { makeSchedulers } from '../core/scheduler';
import { replayCard } from '../core/scheduler/replay';
import { cardRowSchema, libraryChunkSchema, noteSchema, reviewLogRowSchema, settingsSchema } from '../core/schemas';
import type { ChunkUpDB, SettingRow } from './db';
import { makeRepos } from './repositories';

export const BACKUP_FORMAT = 'chunkup-backup';

const isoTimestamp = z.iso.datetime({ precision: 3 });
const settingRowSchema = z
  .strictObject({ key: z.string().min(1), value: z.unknown(), createdAt: isoTimestamp, updatedAt: isoTimestamp })
  // Cài đặt chính phải hợp lệ, nếu không nhập xong app sẽ không mở được trang Cài đặt
  .refine((r) => r.key !== 'app' || settingsSchema.safeParse(r.value).success, {
    path: ['value'],
    message: 'cài đặt không hợp lệ',
  });

/** Trùng id trong cùng một bảng là file hỏng: bulkAdd sẽ ghi được một nửa rồi mới báo lỗi */
const uniqueBy =
  <T>(key: (row: T) => string, name: string) =>
  (rows: T[], ctx: z.RefinementCtx) => {
    const seen = new Set<string>();
    for (const row of rows) {
      if (seen.has(key(row))) ctx.addIssue({ code: 'custom', message: `${name}: trùng id ${key(row)}` });
      seen.add(key(row));
    }
  };

export const backupSchema = z
  .strictObject({
    format: z.literal(BACKUP_FORMAT),
    /** Phiên bản schema Dexie lúc xuất; bản mới hơn app hiện tại thì không nhận */
    schemaVersion: z.number().int().positive(),
    exportedAt: isoTimestamp,
    tables: z.strictObject({
      library: z.array(libraryChunkSchema).superRefine(uniqueBy((r) => r.id, 'library')),
      notes: z.array(noteSchema).superRefine(uniqueBy((r) => r.id, 'notes')),
      cards: z.array(cardRowSchema).superRefine(uniqueBy((r) => r.id, 'cards')),
      reviewLogs: z.array(reviewLogRowSchema).superRefine(uniqueBy((r) => r.id, 'reviewLogs')),
      settings: z.array(settingRowSchema).superRefine(uniqueBy((r) => r.key, 'settings')),
    }),
  })
  // Liên kết phải đầy đủ: thẻ trỏ tới note có thật, log trỏ tới thẻ có thật và đúng note
  .superRefine(({ tables: t }, ctx) => {
    const notes = new Set(t.notes.map((n) => n.id));
    const cards = new Map(t.cards.map((c) => [c.id, c]));
    for (const c of t.cards) {
      if (!notes.has(c.noteId)) ctx.addIssue({ code: 'custom', message: `thẻ ${c.id} trỏ tới note không có` });
    }
    for (const l of t.reviewLogs) {
      const card = cards.get(l.cardId);
      if (!card || card.noteId !== l.noteId || card.facet !== l.facet) {
        ctx.addIssue({ code: 'custom', message: `log ${l.id} không khớp thẻ ${l.cardId}` });
      }
    }
  });

export type Backup = z.output<typeof backupSchema>;

/**
 * Xuất mọi dữ liệu thành object, gọi JSON.stringify là ra file sao lưu.
 * Giữ cả mục đã xoá mềm. Bỏ `cache` vì tra lại được.
 */
export async function exportAll(db: ChunkUpDB, now: Date): Promise<Backup> {
  // Đọc trong một giao dịch để ảnh chụp nhất quán, không lẫn lượt ôn đang ghi dở
  return db.transaction('r', [db.library, db.notes, db.cards, db.reviewLogs, db.settings], async () => ({
    format: BACKUP_FORMAT,
    schemaVersion: db.verno,
    exportedAt: now.toISOString(),
    tables: {
      library: await db.library.toArray(),
      notes: await db.notes.toArray(),
      cards: await db.cards.toArray(),
      reviewLogs: await db.reviewLogs.orderBy('reviewedAt').toArray(),
      settings: (await db.settings.toArray()).filter((r) => !r.key.startsWith(LOCAL_ONLY_PREFIX)),
    },
  }));
}

export interface ImportResult {
  library: number;
  notes: number;
  cards: number;
  reviewLogs: number;
  settings: number;
}

/**
 * Khôi phục sao lưu vào máy CHƯA có dữ liệu học (cài mới / cài lại).
 * Đã có note, thẻ hoặc log thì từ chối: gộp hay thay thế là quyết định của người dùng (GĐ 6).
 * Hỏng một chỗ thì không ghi gì.
 */
export async function importAll(db: ChunkUpDB, data: unknown): Promise<ImportResult> {
  const t = parseBackup(db, data).tables;
  return db.transaction('rw', [db.library, db.notes, db.cards, db.reviewLogs, db.settings], async () => {
    const used = (await db.notes.count()) + (await db.cards.count()) + (await db.reviewLogs.count());
    if (used > 0) throw new Error('Máy này đã có dữ liệu học; hãy chọn Gộp hoặc Thay thế');
    // Thư viện và cài đặt thì ghi đè: máy mới chỉ có bản mặc định vừa nạp.
    // Dấu vân tay thư viện trong file cũ khác bản app thì lần chạy sau ensureLibrary tự đồng bộ lại.
    await db.library.bulkPut(t.library);
    await db.settings.bulkPut(t.settings as SettingRow[]);
    await db.notes.bulkAdd(t.notes);
    await db.cards.bulkAdd(t.cards);
    await db.reviewLogs.bulkAdd(t.reviewLogs);
    return {
      library: t.library.length,
      notes: t.notes.length,
      cards: t.cards.length,
      reviewLogs: t.reviewLogs.length,
      settings: t.settings.length,
    };
  });
}

export interface TableCount {
  table: 'library' | 'notes' | 'cards' | 'reviewLogs' | 'cache' | 'settings';
  total: number;
  /** Số bản ghi đã xoá mềm (chỉ notes và cards có xoá mềm) */
  deleted: number;
}

/** Đếm bản ghi từng bảng cho trang lab/data */
export async function countTables(db: ChunkUpDB): Promise<TableCount[]> {
  return db.transaction('r', [db.library, db.notes, db.cards, db.reviewLogs, db.cache, db.settings], async () => [
    { table: 'library', total: await db.library.count(), deleted: 0 },
    { table: 'notes', total: await db.notes.count(), deleted: await db.notes.filter((r) => !!r.deletedAt).count() },
    { table: 'cards', total: await db.cards.count(), deleted: await db.cards.filter((r) => !!r.deletedAt).count() },
    { table: 'reviewLogs', total: await db.reviewLogs.count(), deleted: 0 },
    { table: 'cache', total: await db.cache.count(), deleted: 0 },
    { table: 'settings', total: await db.settings.count(), deleted: 0 },
  ]);
}

/** Tên file sao lưu theo ngày giờ máy: chunkup-backup-2026-12-02-0815.json */
export function backupFileName(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `chunkup-backup-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.json`;
}

/** Khoá trong bảng settings không đi theo file sao lưu (vd. quyền thư mục sao lưu của riêng máy này) */
export const LOCAL_ONLY_PREFIX = 'local:';

function parseBackup(db: ChunkUpDB, data: unknown): Backup {
  const backup = backupSchema.parse(data);
  if (backup.schemaVersion > db.verno) {
    throw new Error(`File sao lưu từ bản app mới hơn (schema ${backup.schemaVersion}); hãy cập nhật app trước`);
  }
  return backup;
}

export interface MergeResult {
  /** Bản ghi thêm mới hoặc thay bằng bản mới hơn trong file */
  notes: number;
  cards: number;
  reviewLogs: number;
}

/**
 * Gộp file sao lưu vào dữ liệu đang có (vd. đem dữ liệu từ máy khác về).
 * - Note, thẻ: thêm nếu chưa có; đã có thì giữ bản có `updatedAt` mới hơn.
 * - Log: chỉ thêm log chưa có (log không bao giờ sửa).
 * - Cài đặt: giữ của máy này; danh sách "đã biết" thì hợp lại.
 * - Thư viện: giữ bản app đang đóng gói, chỉ thêm cụm máy này chưa có.
 */
export async function mergeAll(db: ChunkUpDB, data: unknown): Promise<MergeResult> {
  const t = parseBackup(db, data).tables;
  // Tạo bộ lập lịch TRƯỚC giao dịch (hàm async ngoài Dexie làm giao dịch tự đóng). Không fuzz để chạy lại ra đúng.
  const schedulers = await makeSchedulers(await makeRepos(db).settingsRepo.get(), { fuzz: false });
  return db.transaction('rw', [db.library, db.notes, db.cards, db.reviewLogs, db.settings], async () => {
    const newer = <R extends { id: string; updatedAt: string }>(incoming: R[], local: (R | undefined)[]) =>
      incoming.filter((r, i) => {
        const l = local[i];
        return !l || r.updatedAt > l.updatedAt;
      });
    const notes = newer(t.notes, await db.notes.bulkGet(t.notes.map((n) => n.id)));
    const cards = newer(t.cards, await db.cards.bulkGet(t.cards.map((c) => c.id)));
    const haveLogs = await db.reviewLogs.bulkGet(t.reviewLogs.map((l) => l.id));
    const logs = t.reviewLogs.filter((_, i) => !haveLogs[i]);
    const haveLib = await db.library.bulkGet(t.library.map((c) => c.id));
    await db.library.bulkAdd(t.library.filter((_, i) => !haveLib[i]));
    await db.notes.bulkPut(notes);
    await db.cards.bulkPut(cards);
    await db.reviewLogs.bulkAdd(logs);

    // Thẻ được ôn trên cả hai máy: log mới đến từ máy kia + log có sẵn ở máy này → chạy lại FSRS
    const touched = new Set(logs.map((l) => l.cardId));
    for (const cardId of touched) {
      const all = await db.reviewLogs.where('cardId').equals(cardId).toArray();
      const row = await db.cards.get(cardId);
      if (!row || all.length === logs.filter((l) => l.cardId === cardId).length) continue; // chỉ một máy ôn → giữ thẻ đã gộp
      const mem = replayCard(schedulers[row.facet], new Date(row.createdAt), row.id, all);
      // biome-ignore lint/complexity/useMathMinMax: so sánh chuỗi ISO, Math.max sẽ ra NaN
      const last = all.reduce((m, l) => (l.reviewedAt > m ? l.reviewedAt : m), row.updatedAt);
      await db.cards.put({ ...row, mem, dueAt: mem.dueAt.toISOString(), updatedAt: last });
    }

    const known = t.settings.find((r) => r.key === 'knownLibrary');
    if (known && Array.isArray(known.value)) {
      const mine = await db.settings.get('knownLibrary');
      const set = new Set([...(Array.isArray(mine?.value) ? mine.value : []), ...known.value].map(String));
      await db.settings.put({
        key: 'knownLibrary',
        value: [...set].sort(),
        createdAt: mine?.createdAt ?? known.createdAt,
        updatedAt: mine && mine.updatedAt > known.updatedAt ? mine.updatedAt : known.updatedAt,
      });
    }
    // Khoá còn thiếu (vd. trạng thái duyệt lô) thì thêm; khoá đã có thì giữ của máy này
    const haveSet = await db.settings.bulkGet(t.settings.map((r) => r.key));
    await db.settings.bulkAdd(
      t.settings.filter((r, i) => !haveSet[i] && !r.key.startsWith(LOCAL_ONLY_PREFIX)) as SettingRow[],
    );
    return { notes: notes.length, cards: cards.length, reviewLogs: logs.length };
  });
}

/**
 * Thay toàn bộ dữ liệu bằng file sao lưu. Trả về bản an toàn của dữ liệu cũ để bên gọi lưu lại trước.
 * Log bị khoá không cho xoá, nên thay thế = xoá hẳn DB rồi tạo lại và nhập như máy mới.
 * Khoá `local:` (quyền thư mục sao lưu) được giữ lại.
 */
export async function replaceAll(
  db: ChunkUpDB,
  data: unknown,
  now: Date,
  saveSafety: (safety: Backup) => Promise<void>,
): Promise<ImportResult> {
  // Kiểm tra file TRƯỚC khi đụng vào dữ liệu: file hỏng thì không mất gì
  const backup = parseBackup(db, data);
  const safety = await exportAll(db, now);
  await saveSafety(safety);
  const localOnly = await db.settings.where('key').startsWith(LOCAL_ONLY_PREFIX).toArray();
  await db.delete();
  await db.open();
  const result = await importAll(db, backup);
  if (localOnly.length) await db.settings.bulkPut(localOnly);
  return result;
}
