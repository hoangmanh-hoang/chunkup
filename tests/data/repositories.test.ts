import 'fake-indexeddb/auto';
import { DefaultScheduler, Rating } from 'ts-fsrs';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import seed from '../../data/seed/starter-sample.json';
import { fsrsCardSchema, fsrsRevlogSchema } from '../../src/core/schemas';
import { DEFAULT_SETTINGS } from '../../src/core/settings';
import { ChunkUpDB } from '../../src/data/db';
import { makeRepos } from '../../src/data/repositories';
import type { NewNote } from '../../src/data/repositories/notesRepo';

const NOW = new Date('2026-12-02T08:00:00.000Z');
const LATER = new Date('2026-12-02T09:00:00.000Z');
const input: NewNote = {
  origin: 'notebook',
  chunk: 'make a decision',
  meaningVi: 'đưa ra quyết định',
  examples: [],
  tags: [],
  status: 'new',
  leech: false,
};

let db: ChunkUpDB;
let repos: ReturnType<typeof makeRepos>;
let scheduler: Awaited<ReturnType<typeof DefaultScheduler<'FSRS-6'>>>;
let n = 0;

beforeAll(async () => {
  scheduler = await DefaultScheduler({ version: 'FSRS-6', enableFuzz: false, learningSteps: ['1m', '10m'] });
});
beforeEach(() => {
  db = new ChunkUpDB(`test-${n++}`);
  repos = makeRepos(db);
});
afterEach(async () => {
  await db.delete();
});

const newMem = (now = NOW) => fsrsCardSchema.parse(scheduler.newCard({ now }));
const create = () => repos.notesRepo.create(input, newMem(), NOW);
async function reviewInput(cardId: string) {
  const card = await repos.cardsRepo.get(cardId);
  if (!card) throw new Error('thiếu thẻ');
  const out = scheduler.review({ card: card.mem, grade: Rating.Good, now: LATER });
  return {
    cardId,
    nextMem: fsrsCardSchema.parse(out.card),
    revlog: fsrsRevlogSchema.parse(out.revlog),
    auto: true,
    durationMs: 4000,
    hints: 0,
    exampleIdx: 2,
  };
}

describe('libraryRepo', () => {
  it('ghi 17 cụm, ghi lại không nhân đôi, lọc đúng', async () => {
    await repos.libraryRepo.upsertMany(seed);
    await repos.libraryRepo.upsertMany(seed);
    expect(await repos.libraryRepo.count()).toBe(17);
    expect(await repos.libraryRepo.get('allow-sb-to-v')).toEqual(seed[0]);
    const want = seed.filter((c) => c.pack === 'A' && c.topics.includes('office')).length;
    expect(want).toBeGreaterThan(0);
    expect(await repos.libraryRepo.list({ pack: 'A', topic: 'office' })).toHaveLength(want);
  });
  it('một mục hỏng thì không ghi mục nào', async () => {
    await expect(repos.libraryRepo.upsertMany([seed[0], { id: 'x' }])).rejects.toThrow();
    expect(await repos.libraryRepo.count()).toBe(0);
  });
});

describe('notesRepo', () => {
  it('lưu note kèm thẻ recognize; đóng rồi mở lại vẫn còn và ngày vẫn là Date', async () => {
    const { note, card } = await create();
    db.close();
    const again = new ChunkUpDB(db.name);
    const r = makeRepos(again);
    expect(await r.notesRepo.get(note.id)).toEqual(note);
    const stored = await r.cardsRepo.get(card.id);
    expect(stored).toEqual(card);
    expect(stored?.mem.dueAt).toBeInstanceOf(Date);
    again.close();
    await db.open();
  });
  it('thẻ ghi lỗi thì note cũng không được ghi', async () => {
    const mem = newMem();
    await repos.notesRepo.create(input, mem, NOW);
    await expect(repos.notesRepo.create(input, mem, NOW)).rejects.toThrow();
    expect(await db.notes.count()).toBe(1);
  });
  it('sửa: đổi updatedAt, giữ createdAt; dữ liệu sai thì không ghi', async () => {
    const { note } = await create();
    const next = await repos.notesRepo.update(note.id, { tags: ['work'] }, LATER);
    expect(next).toEqual({ ...note, tags: ['work'], updatedAt: LATER.toISOString() });
    await expect(repos.notesRepo.update(note.id, { chunk: '' }, LATER)).rejects.toThrow();
    expect(await repos.notesRepo.get(note.id)).toEqual(next);
  });
  it('xoá mềm: ẩn khỏi danh sách và hàng đợi nhưng DB vẫn còn; khôi phục được', async () => {
    const { note, card } = await create();
    await repos.notesRepo.softDelete(note.id, LATER);
    expect(await repos.notesRepo.list()).toEqual([]);
    expect(await repos.notesRepo.get(note.id)).toBeUndefined();
    expect(await repos.cardsRepo.listDue(LATER)).toEqual([]);
    expect(await db.notes.count()).toBe(1);
    expect(await db.cards.count()).toBe(1);
    await expect(repos.notesRepo.update(note.id, { tags: [] }, LATER)).rejects.toThrow('đã xoá');

    await repos.notesRepo.restore(note.id, LATER);
    expect(await repos.notesRepo.list()).toHaveLength(1);
    expect((await repos.cardsRepo.listDue(LATER)).map((c) => c.id)).toEqual([card.id]);
  });
  it('khôi phục không làm sống lại thẻ đã xoá từ trước', async () => {
    const { note, card } = await create();
    await db.cards.update(card.id, { deletedAt: NOW.toISOString() });
    await repos.notesRepo.softDelete(note.id, LATER);
    await repos.notesRepo.restore(note.id, LATER);
    expect(await repos.cardsRepo.listByNote(note.id)).toEqual([]);
  });
  it('tìm theo libraryId', async () => {
    const lib: NewNote = { ...input, origin: 'library', libraryId: 'allow-sb-to-v' };
    const { note } = await repos.notesRepo.create(lib, newMem(), NOW);
    expect((await repos.notesRepo.findByLibraryId('allow-sb-to-v'))?.id).toBe(note.id);
    expect(await repos.notesRepo.list({ origin: 'notebook' })).toEqual([]);
  });
});

describe('cardsRepo', () => {
  it('đến hạn: đúng mốc thì có, chưa tới thì không, sắp sớm trước, bỏ thẻ nghỉ', async () => {
    const { note } = await repos.notesRepo.create(input, newMem(LATER), NOW);
    const early = await repos.cardsRepo.add(note.id, 'cloze', newMem(NOW), NOW);
    expect((await repos.cardsRepo.listDue(NOW)).map((c) => c.facet)).toEqual(['cloze']);
    expect((await repos.cardsRepo.listDue(LATER)).map((c) => c.facet)).toEqual(['cloze', 'recognize']);
    expect(await repos.cardsRepo.listDue(new Date(NOW.getTime() - 1))).toEqual([]);
    await repos.cardsRepo.setRetired(early.id, true, LATER);
    expect((await repos.cardsRepo.listDue(LATER)).map((c) => c.facet)).toEqual(['recognize']);
  });
  it('không cho hai thẻ cùng kỹ năng, không thêm vào note không tồn tại', async () => {
    const { note } = await create();
    await expect(repos.cardsRepo.add(note.id, 'recognize', newMem(), NOW)).rejects.toThrow('đã có thẻ');
    await expect(repos.cardsRepo.add(crypto.randomUUID(), 'cloze', newMem(), NOW)).rejects.toThrow('Không có note');
  });
});

describe('logsRepo', () => {
  it('ghi một lượt ôn: thẻ và log cùng đổi', async () => {
    const { card } = await create();
    const out = await repos.logsRepo.recordReview(await reviewInput(card.id), LATER);
    expect(await repos.cardsRepo.get(card.id)).toEqual(out.card);
    expect(out.card).toMatchObject({ lastExampleIdx: 2, mem: { reps: 1 } });
    expect(await repos.logsRepo.listByCard(card.id)).toEqual([out.log]);
    expect(await repos.logsRepo.listBetween(LATER, new Date(LATER.getTime() + 1))).toHaveLength(1);
    expect(await repos.logsRepo.listBetween(NOW, LATER)).toHaveLength(0);
  });
  it('log hỏng thì thẻ giữ nguyên', async () => {
    const { card } = await create();
    const bad = { ...(await reviewInput(card.id)), hints: -1 };
    await expect(repos.logsRepo.recordReview(bad, LATER)).rejects.toThrow();
    expect(await repos.cardsRepo.get(card.id)).toEqual(card);
    expect(await repos.logsRepo.count()).toBe(0);
  });
  it('ghi log thất bại giữa chừng thì thẻ được hoàn lại', async () => {
    const { card } = await create();
    const review = await reviewInput(card.id);
    db.reviewLogs.hook('creating', () => {
      throw new Error('giả lập lỗi đĩa');
    });
    await expect(repos.logsRepo.recordReview(review, LATER)).rejects.toThrow('giả lập lỗi đĩa');
    expect(await repos.cardsRepo.get(card.id)).toEqual(card);
  });
  it('hai tab cùng nộp một lượt ôn: chỉ nhận lần đầu', async () => {
    const { card } = await create();
    const review = await reviewInput(card.id);
    const results = await Promise.allSettled([
      repos.logsRepo.recordReview(review, LATER),
      repos.logsRepo.recordReview(review, LATER),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(await repos.logsRepo.count()).toBe(1);
  });
  it('log không sửa, không xoá được kể cả gọi thẳng Dexie', async () => {
    const { card } = await create();
    const { log } = await repos.logsRepo.recordReview(await reviewInput(card.id), LATER);
    await expect(db.reviewLogs.update(log.id, { hints: 9 })).rejects.toThrow('chỉ thêm');
    await expect(db.reviewLogs.put({ ...log, hints: 9 })).rejects.toThrow('chỉ thêm');
    await expect(db.reviewLogs.delete(log.id)).rejects.toThrow('chỉ thêm');
    await expect(db.reviewLogs.clear()).rejects.toThrow('chỉ thêm');
    expect(await repos.logsRepo.listByCard(card.id)).toEqual([log]);
  });
});

describe('settingsRepo', () => {
  it('chưa lưu thì trả mặc định; sửa một mục không mất mục khác', async () => {
    expect(await repos.settingsRepo.get()).toEqual(DEFAULT_SETTINGS);
    await repos.settingsRepo.update({ newCap: 5 }, NOW);
    await repos.settingsRepo.update({ voice: { name: '', mode: 'linked' } }, LATER);
    expect(await repos.settingsRepo.get()).toEqual({
      ...DEFAULT_SETTINGS,
      newCap: 5,
      voice: { name: '', mode: 'linked' },
    });
    expect(await db.settings.get('app')).toMatchObject({
      createdAt: NOW.toISOString(),
      updatedAt: LATER.toISOString(),
    });
  });
  it('giá trị sai thì từ chối, bản cũ giữ nguyên', async () => {
    await expect(repos.settingsRepo.update({ newCap: -1 }, NOW)).rejects.toThrow();
    expect(await repos.settingsRepo.get()).toEqual(DEFAULT_SETTINGS);
  });
});

describe('Chuyển cài đặt cũ (3 giờ nhắc → tối đa 2)', () => {
  it('bản lưu đúng mặc định cũ → mặc định mới; giữ nguyên lựa chọn khác (giọng đọc)', async () => {
    const voice = { name: 'Microsoft Brian Multilingual Online (Natural)', mode: 'slow' as const };
    await db.settings.put({
      key: 'app',
      value: { ...DEFAULT_SETTINGS, voice, goldenHours: ['07:30', '12:30', '21:00'] },
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
    });
    const s = await repos.settingsRepo.get();
    expect(s.goldenHours).toEqual(DEFAULT_SETTINGS.goldenHours);
    expect(s.voice).toEqual(voice);
  });
  it('người dùng tự đặt 3 giờ khác → giữ 2 giờ đầu', async () => {
    await db.settings.put({
      key: 'app',
      value: { ...DEFAULT_SETTINGS, goldenHours: ['06:00', '13:00', '22:00'] },
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
    });
    expect((await repos.settingsRepo.get()).goldenHours).toEqual(['06:00', '13:00']);
  });
});
