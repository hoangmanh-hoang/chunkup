import 'fake-indexeddb/auto';
import { DefaultScheduler, Rating } from 'ts-fsrs';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import starter from '../../data/seed/starter-sample.json';
import { fsrsCardSchema, fsrsRevlogSchema } from '../../src/core/schemas';
import { exportAll, importAll, mergeAll, replaceAll } from '../../src/data/backup';
import { ChunkUpDB } from '../../src/data/db';
import { makeRepos } from '../../src/data/repositories';
import { ensureLibrary } from '../../src/data/seed';

const NOW = new Date('2026-12-02T08:00:00.000Z');
const DAY = 86_400_000;
let n = 0;
let scheduler: Awaited<ReturnType<typeof DefaultScheduler<'FSRS-6'>>>;
const dbs: ChunkUpDB[] = [];
const fresh = () => {
  const db = new ChunkUpDB(`backup-${n++}`);
  dbs.push(db);
  return db;
};

beforeAll(async () => {
  scheduler = await DefaultScheduler({ version: 'FSRS-6', enableFuzz: false, learningSteps: ['1m', '10m'] });
});
afterEach(async () => {
  for (const db of dbs.splice(0)) await db.delete();
});

/** Máy "đang dùng": thư viện + 10 note, mỗi note ôn 3 lượt, 1 note xoá mềm, cài đặt đã đổi, 1 cụm đã duyệt */
async function makeUsedDb(): Promise<ChunkUpDB> {
  const db = fresh();
  const r = makeRepos(db);
  await ensureLibrary(db, NOW, starter);
  await db.library.update('allow-sb-to-v', { reviewed: true });
  await r.settingsRepo.update({ newCap: 6, voice: { name: 'Microsoft Andrew', mode: 'linked' } }, NOW);
  const ids: string[] = [];
  for (let i = 0; i < 10; i++) {
    const { note, card } = await r.notesRepo.create(
      {
        origin: 'notebook',
        chunk: `chunk ${i}`,
        meaningVi: `cụm ${i}`,
        examples: [],
        tags: ['web'],
        status: 'learning',
        leech: false,
      },
      fsrsCardSchema.parse(scheduler.newCard({ now: NOW })),
      NOW,
    );
    ids.push(note.id);
    let mem = card.mem;
    for (let k = 0; k < 3; k++) {
      const at = new Date(Math.max(mem.dueAt.getTime(), NOW.getTime() + k * DAY));
      const out = scheduler.review({ card: mem, grade: k === 1 && i % 3 === 0 ? Rating.Again : Rating.Good, now: at });
      const { card: c } = await r.logsRepo.recordReview(
        {
          cardId: card.id,
          nextMem: fsrsCardSchema.parse(out.card),
          revlog: fsrsRevlogSchema.parse(out.revlog),
          auto: true,
          durationMs: 5000,
          hints: 0,
        },
        at,
      );
      mem = c.mem;
    }
  }
  await r.notesRepo.softDelete(ids[0] as string, NOW);
  return db;
}

describe('xuất rồi nhập lại', () => {
  let src: ChunkUpDB;
  beforeEach(async () => {
    src = await makeUsedDb();
  });

  it('máy mới (đã tự nạp thư viện) nhập file thì dữ liệu giống hệt, kể cả mục xoá mềm', async () => {
    const file = JSON.stringify(await exportAll(src, NOW));
    const dst = fresh();
    await ensureLibrary(dst, NOW, starter); // như background vừa cài lại
    expect(await importAll(dst, JSON.parse(file))).toEqual({
      library: 17,
      notes: 10,
      cards: 10,
      reviewLogs: 30,
      settings: 2,
    });
    expect(await exportAll(dst, NOW)).toEqual(await exportAll(src, NOW));
    // Ngày trong thẻ là Date thật, ôn tiếp được ngay
    const [card] = await dst.cards.toArray();
    if (!card) throw new Error('thiếu thẻ');
    expect(card.mem.dueAt).toBeInstanceOf(Date);
    expect(() => scheduler.review({ card: card.mem, grade: Rating.Good, now: card.mem.dueAt })).not.toThrow();
    // Xoá mềm vẫn ẩn sau khi nhập
    expect(await makeRepos(dst).notesRepo.list()).toHaveLength(9);
    expect((await makeRepos(dst).libraryRepo.get('allow-sb-to-v'))?.reviewed).toBe(true);
  });

  it('xuất → nhập → xuất ra đúng từng byte', async () => {
    const a = JSON.stringify(await exportAll(src, NOW));
    const dst = fresh();
    await importAll(dst, JSON.parse(a));
    expect(JSON.stringify(await exportAll(dst, NOW))).toBe(a);
  });

  it('lỗi ghi giữa chừng: thư viện và cài đặt của máy mới không bị ghi dở', async () => {
    const file = JSON.parse(JSON.stringify(await exportAll(src, NOW)));
    const dst = fresh();
    await ensureLibrary(dst, NOW, starter);
    const before = JSON.stringify(await exportAll(dst, NOW));
    dst.reviewLogs.hook('creating', () => {
      throw new Error('giả lập lỗi đĩa');
    });
    await expect(importAll(dst, file)).rejects.toThrow('giả lập lỗi đĩa');
    expect(JSON.stringify(await exportAll(dst, NOW))).toBe(before);
  });

  it('không xuất bộ nhớ đệm tra từ', async () => {
    await src.cache.put({ key: 'k', kind: 'lookup', value: 1, createdAt: NOW.toISOString() });
    expect(Object.keys((await exportAll(src, NOW)).tables)).not.toContain('cache');
  });

  it('máy đã có dữ liệu học: từ chối, không đụng gì', async () => {
    const file = JSON.parse(JSON.stringify(await exportAll(src, NOW)));
    const before = JSON.stringify(await exportAll(src, NOW));
    await expect(importAll(src, file)).rejects.toThrow('đã có dữ liệu học');
    expect(JSON.stringify(await exportAll(src, NOW))).toBe(before);
  });
});

// biome-ignore lint/suspicious/noExplicitAny: file JSON thô, test cố tình sửa hỏng tuỳ ý
type RawFile = Record<string, any>;

describe('file hỏng: không ghi gì', () => {
  let file: RawFile;
  beforeEach(async () => {
    file = JSON.parse(JSON.stringify(await exportAll(await makeUsedDb(), NOW)));
  });
  const cases: [string, (f: RawFile) => void, RegExp?][] = [
    [
      'sai định dạng',
      (f) => {
        f.format = 'anki';
      },
    ],
    [
      'từ bản app mới hơn',
      (f) => {
        f.schemaVersion = 99;
      },
      /mới hơn/,
    ],
    [
      'thẻ mồ côi',
      (f) => {
        f.tables.notes.shift();
      },
    ],
    [
      'log trỏ thẻ không có',
      (f) => {
        f.tables.cards.pop();
      },
    ],
    [
      'trùng id log',
      (f) => {
        f.tables.reviewLogs.push(f.tables.reviewLogs[0]);
      },
      /trùng id/,
    ],
    [
      'một log hỏng ở cuối',
      (f) => {
        f.tables.reviewLogs.at(-1).rating = 7;
      },
    ],
    [
      'cài đặt hỏng',
      (f) => {
        f.tables.settings.find((s: { key: string }) => s.key === 'app').value.newCap = -1;
      },
    ],
    [
      'thiếu bảng',
      (f) => {
        delete f.tables.cards;
      },
    ],
  ];
  it.each(cases)('%s', async (_name, broke, msg) => {
    broke(file);
    const dst = fresh();
    await ensureLibrary(dst, NOW, starter);
    const before = JSON.stringify(await exportAll(dst, NOW));
    await expect(importAll(dst, file)).rejects.toThrow(msg);
    expect(JSON.stringify(await exportAll(dst, NOW))).toBe(before);
  });
});

describe('countTables và tên file', () => {
  it('đếm đúng cả số đã xoá mềm', async () => {
    const db = await makeUsedDb();
    const { countTables } = await import('../../src/data/backup');
    expect(await countTables(db)).toEqual([
      { table: 'library', total: 17, deleted: 0 },
      { table: 'notes', total: 10, deleted: 1 },
      { table: 'cards', total: 10, deleted: 1 },
      { table: 'reviewLogs', total: 30, deleted: 0 },
      { table: 'cache', total: 0, deleted: 0 },
      { table: 'settings', total: 2, deleted: 0 },
    ]);
  });
  it('tên file theo giờ máy, đủ 2 chữ số', async () => {
    const { backupFileName } = await import('../../src/data/backup');
    expect(backupFileName(new Date(2026, 0, 5, 7, 3))).toBe('chunkup-backup-2026-01-05-0703.json');
  });
});

describe('Gộp và Thay thế (GĐ 6)', () => {
  const LATER = new Date(NOW.getTime() + 10 * DAY);

  it('gộp: thêm note/thẻ/log chưa có, giữ bản mới hơn, giữ cài đặt máy này, hợp "đã biết"', async () => {
    const src = await makeUsedDb();
    await makeRepos(src).libraryRepo.setKnown('want-sb-to-v', true, NOW);
    const file = JSON.parse(JSON.stringify(await exportAll(src, NOW)));
    const dst = await makeUsedDb(); // máy khác: 10 note riêng
    const r = makeRepos(dst);
    await r.settingsRepo.update({ newCap: 3 }, LATER);
    await r.libraryRepo.setKnown('allow-sb-to-v', true, NOW);
    // Một note trùng id nhưng máy này sửa sau: phải giữ bản máy này
    const shared = file.tables.notes[1];
    await dst.notes.add({ ...shared, meaningVi: 'bản máy này', updatedAt: LATER.toISOString() });
    const res = await mergeAll(dst, file);
    expect(res).toEqual({ notes: 9, cards: 10, reviewLogs: 30 });
    expect(await dst.notes.count()).toBe(20);
    expect((await dst.notes.get(shared.id))?.meaningVi).toBe('bản máy này');
    expect(await dst.reviewLogs.count()).toBe(60);
    expect((await r.settingsRepo.get()).newCap).toBe(3);
    expect([...(await r.libraryRepo.known())].sort()).toEqual(['allow-sb-to-v', 'want-sb-to-v']);
    // Gộp lần hai không đổi gì
    expect(await mergeAll(dst, file)).toEqual({ notes: 0, cards: 0, reviewLogs: 0 });
  });

  it('gộp: bản trong file mới hơn thì thay', async () => {
    const src = await makeUsedDb();
    const file = JSON.parse(JSON.stringify(await exportAll(src, NOW)));
    file.tables.notes[2].meaningVi = 'sửa ở máy kia';
    file.tables.notes[2].updatedAt = LATER.toISOString();
    expect((await mergeAll(src, file)).notes).toBe(1);
    expect((await src.notes.get(file.tables.notes[2].id))?.meaningVi).toBe('sửa ở máy kia');
  });

  it('thay thế: lưu bản an toàn trước, dữ liệu cũ mất hết, giữ khoá local:', async () => {
    const src = await makeUsedDb();
    const file = JSON.parse(JSON.stringify(await exportAll(src, NOW)));
    const dst = await makeUsedDb();
    await dst.settings.put({
      key: 'local:backupDir',
      value: { x: 1 },
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
    });
    const old = await exportAll(dst, NOW);
    let safety: unknown;
    await replaceAll(dst, file, NOW, async (s) => {
      safety = s;
    });
    expect(safety).toEqual(old);
    expect(old.tables.settings.some((s) => s.key.startsWith('local:'))).toBe(false);
    expect(JSON.parse(JSON.stringify(await exportAll(dst, NOW)))).toEqual(file);
    expect((await dst.settings.get('local:backupDir'))?.value).toEqual({ x: 1 });
  });

  it('thay thế: file hỏng hoặc lưu bản an toàn lỗi thì không mất gì', async () => {
    const dst = await makeUsedDb();
    const before = JSON.stringify(await exportAll(dst, NOW));
    await expect(replaceAll(dst, { format: 'x' }, NOW, async () => {})).rejects.toThrow();
    const file = JSON.parse(before);
    await expect(
      replaceAll(dst, file, NOW, async () => {
        throw new Error('đĩa đầy');
      }),
    ).rejects.toThrow('đĩa đầy');
    expect(JSON.stringify(await exportAll(dst, NOW))).toBe(before);
  });
});
