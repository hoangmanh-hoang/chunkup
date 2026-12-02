import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import reviewed from '../../data/library/A-A2.json';
import starter from '../../data/seed/starter-sample.json';
import { ChunkUpDB } from '../../src/data/db';
import { draftBundle } from '../../src/data/draftBundle';
import { makeDraftService } from '../../src/data/drafts';
import { makeRepos } from '../../src/data/repositories';
import { ensureLibrary } from '../../src/data/seed';
import { introduceLibraryChunk, loadSession } from '../../src/data/session';

const FILE = '2026-12-02-A-A2.json';
// Dùng lại lô A-A2 làm lô nháp giả (bỏ dấu duyệt) để thử màn Duyệt dữ liệu
const draft = reviewed.map((c) => ({ ...c, reviewed: false }));
const D = new Date(2026, 11, 2, 9);
let db: ChunkUpDB;
let svc: ReturnType<typeof makeDraftService>;
let n = 0;
beforeEach(async () => {
  db = new ChunkUpDB(`drafts-${n++}`);
  await ensureLibrary(db, D, starter);
  svc = makeDraftService(db, { [FILE]: draft });
});
afterEach(async () => {
  await db.delete();
});

describe('Lô nháp đóng gói sẵn', () => {
  it('import.meta.glob chỉ lấy file .json trong drafts/', () => {
    expect(Object.keys(draftBundle).every((k) => k.endsWith('.json'))).toBe(true);
  });
  it('liệt kê 50 cụm, chưa có quyết định', async () => {
    const [f] = await svc.list();
    expect(f?.entries).toHaveLength(50);
    expect(f?.entries.every((e) => e.decision === undefined)).toBe(true);
  });
});

describe('Duyệt: Chấp nhận / Sửa / Bỏ', () => {
  const id = 'want-sb-to-v';
  it('chấp nhận → vào thư viện với reviewed: true, học được ngay', async () => {
    await svc.decide(FILE, id, 'accepted', undefined, D);
    const { libraryRepo } = makeRepos(db);
    expect(await libraryRepo.get(id)).toMatchObject({ id, reviewed: true });
    expect(await libraryRepo.count()).toBeGreaterThan(17);
    const s = await loadSession(db, D, { fuzz: false });
    expect(s.contents.has(id)).toBe(true);
  });
  it('sửa rồi chấp nhận → thư viện và file xuất dùng bản sửa', async () => {
    const edited = { ...draft[0], meaning_vi_chunk: 'muốn ai đó làm gì' };
    await svc.decide(FILE, id, 'accepted', edited, D);
    expect((await makeRepos(db).libraryRepo.get(id))?.meaning_vi_chunk).toBe('muốn ai đó làm gì');
    const out = await svc.exportAccepted(FILE);
    expect(out).toEqual([{ ...edited, reviewed: true }]);
    expect((await svc.list())[0]?.entries[0]?.edited?.meaning_vi_chunk).toBe('muốn ai đó làm gì');
  });
  it('bản sửa hỏng (câu không chứa cụm) → báo lỗi, không ghi gì', async () => {
    const first = draft[0];
    if (!first) throw new Error();
    const broken = {
      ...first,
      examples: [{ en: 'I like green tea a lot.', vi: 'Tôi rất thích trà xanh.' }, ...first.examples.slice(1)],
    };
    await expect(svc.decide(FILE, id, 'accepted', broken, D)).rejects.toThrow('không khớp mẫu');
    expect(await makeRepos(db).libraryRepo.get(id)).toBeUndefined();
    expect((await svc.list())[0]?.entries[0]?.decision).toBeUndefined();
  });
  it('không cho đổi id khi sửa', async () => {
    await expect(svc.decide(FILE, id, 'accepted', { ...draft[0], id: 'khac' }, D)).rejects.toThrow('id');
  });
  it('bỏ sau khi đã chấp nhận (chưa ai học) → gỡ khỏi thư viện; đã học thì giữ', async () => {
    await svc.decide(FILE, id, 'accepted', undefined, D);
    await svc.decide(FILE, id, 'rejected', undefined, D);
    expect(await makeRepos(db).libraryRepo.get(id)).toBeUndefined();

    const other = 'tell-sb-to-v';
    await svc.decide(FILE, other, 'accepted', undefined, D);
    const s = await loadSession(db, D, { fuzz: false });
    const lib = await makeRepos(db).libraryRepo.get(other);
    if (!lib) throw new Error();
    await introduceLibraryChunk(db, lib, s.schedulers, D);
    await svc.decide(FILE, other, 'rejected', undefined, D);
    expect(await makeRepos(db).libraryRepo.get(other)).toBeDefined();
  });
  it('xuất chỉ gồm cụm đã chấp nhận, đều reviewed: true; quyết định đi theo bản sao lưu', async () => {
    await svc.decide(FILE, 'want-sb-to-v', 'accepted', undefined, D);
    await svc.decide(FILE, 'tell-sb-to-v', 'rejected', undefined, D);
    const out = await svc.exportAccepted(FILE);
    expect(out.map((c) => c.id)).toEqual(['want-sb-to-v']);
    const backup = await makeRepos(db).backupRepo.exportAll(D);
    expect(backup.tables.settings.some((r) => r.key === `draftReview:${FILE}`)).toBe(true);
  });
  it('bỏ quyết định (null) → về trạng thái chờ', async () => {
    await svc.decide(FILE, id, 'rejected', undefined, D);
    await svc.decide(FILE, id, null, undefined, D);
    expect((await svc.list())[0]?.entries[0]?.decision).toBeUndefined();
  });
});
