import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import seed from '../../data/seed/starter-sample.json';
import { ChunkUpDB } from '../../src/data/db';
import { makeRepos } from '../../src/data/repositories';
import { bundledLibrary, ensureLibrary, fingerprint } from '../../src/data/seed';

const NOW = new Date('2026-12-02T08:00:00.000Z');
// Mọi file thư viện đã duyệt (cùng cách app đóng gói) — test không gõ cứng số cụm
const libFiles = import.meta.glob('../../data/library/*.json', { eager: true, import: 'default' }) as Record<
  string,
  unknown[]
>;
const libTotal = Object.values(libFiles).reduce((n, f) => n + f.length, 0);
// Bản mẫu "chưa duyệt" để thử luật giữ dấu duyệt
const draftSeed = seed.map((c) => ({ ...c, reviewed: false }));
let db: ChunkUpDB;
let n = 0;
beforeEach(() => {
  db = new ChunkUpDB(`seed-${n++}`);
});
afterEach(async () => {
  await db.delete();
});

describe('Thư viện đóng gói', () => {
  it('gồm 17 cụm mẫu + mọi file data/library/*.json (không gồm drafts)', () => {
    const all = bundledLibrary();
    expect(all).toHaveLength(seed.length + libTotal);
    expect(libTotal).toBeGreaterThanOrEqual(283);
  });
  it('dấu vân tay đổi khi nội dung đổi, giữ nguyên khi không đổi', () => {
    expect(fingerprint(seed)).toBe(fingerprint(JSON.parse(JSON.stringify(seed))));
    expect(fingerprint([{ ...seed[0], notes_vi: 'khác' }, ...seed.slice(1)])).not.toBe(fingerprint(seed));
  });
});

describe('ensureLibrary', () => {
  it('DB trống: nạp đủ thư viện đóng gói; gọi lần hai thì bỏ qua', async () => {
    const total = seed.length + libTotal;
    expect(await ensureLibrary(db, NOW)).toMatchObject({ loaded: true, count: total });
    expect(await makeRepos(db).libraryRepo.get('want-sb-to-v')).toMatchObject({ reviewed: true });
    expect((await ensureLibrary(db, NOW)).loaded).toBe(false);
  });

  it('gọi 3 lần cùng lúc: chỉ một lần nạp thật', async () => {
    const all = await Promise.all([ensureLibrary(db, NOW), ensureLibrary(db, NOW), ensureLibrary(db, NOW)]);
    expect(all.filter((r) => r.loaded)).toHaveLength(1);
  });

  it('nội dung mới: cập nhật, không xoá cụm cũ, giữ reviewed nếu nội dung không đổi', async () => {
    await ensureLibrary(db, NOW, draftSeed);
    const [a, b] = draftSeed;
    if (!a || !b) throw new Error('thiếu seed');
    await db.library.bulkUpdate([a, b].map((c) => ({ key: c.id, changes: { reviewed: true } })));
    const v2 = [a, { ...b, notes_vi: 'ghi chú mới' }, ...draftSeed.slice(2)];
    expect(await ensureLibrary(db, NOW, v2)).toMatchObject({ loaded: true, count: 17 });
    expect((await db.library.get(a.id))?.reviewed).toBe(true);
    expect(await db.library.get(b.id)).toMatchObject({ reviewed: false, notes_vi: 'ghi chú mới' });
  });

  it('dữ liệu hỏng hoặc trùng id: không ghi gì, lần sau nạp lại được', async () => {
    await expect(ensureLibrary(db, NOW, [seed[0], { id: 'hong' }])).rejects.toThrow();
    await expect(ensureLibrary(db, NOW, [seed[0], seed[0]])).rejects.toThrow('trùng id');
    expect(await db.library.count()).toBe(0);
    expect((await ensureLibrary(db, NOW)).loaded).toBe(true);
  });

  it('không đụng tới cài đặt của người dùng', async () => {
    const { settingsRepo } = makeRepos(db);
    const saved = await settingsRepo.update({ newCap: 5 }, NOW);
    await ensureLibrary(db, NOW);
    expect(await settingsRepo.get()).toEqual(saved);
  });
});
