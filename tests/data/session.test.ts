import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import starter from '../../data/seed/starter-sample.json';
import { ratingFor } from '../../src/core/grading';
import { ChunkUpDB } from '../../src/data/db';
import { makeRepos } from '../../src/data/repositories';
import { ensureLibrary } from '../../src/data/seed';
import { commitReview, introduceLibraryChunk, loadSession } from '../../src/data/session';

// Giờ máy: 9:00 sáng (sau mốc 4:00 bắt đầu ngày học)
const D = (day: number, h = 9, m = 0) => new Date(2026, 11, day, h, m);
let db: ChunkUpDB;
let n = 0;
beforeEach(async () => {
  db = new ChunkUpDB(`session-${n++}`);
  await ensureLibrary(db, D(2), starter);
});
afterEach(async () => {
  await db.delete();
});

describe('Phiên đầu tiên với 17 cụm mẫu (docs/08 GĐ 4)', () => {
  it('ngày đầu: 10 cụm mới (newCap), không có thẻ ôn', async () => {
    const s = await loadSession(db, D(2), { fuzz: false });
    expect(s.queue.items).toHaveLength(10);
    expect(s.queue.items.every((x) => x.kind === 'new-library')).toBe(true);
  });

  it('học 10 thẻ: đúng / sai / gợi ý → log có đúng điểm 1–4 và cờ auto', async () => {
    const s = await loadSession(db, D(2), { fuzz: false });
    const repos = makeRepos(db);
    // Kịch bản: 6 đúng thường, 2 sai, 1 dùng gợi ý, 1 người học tự sửa điểm ("Thực ra mình đúng")
    const plan = [
      { verdict: 'exact', hints: 0, auto: true },
      { verdict: 'exact', hints: 0, auto: true },
      { verdict: 'wrong', hints: 0, auto: true },
      { verdict: 'exact', hints: 1, auto: true },
      { verdict: 'exact', hints: 0, auto: true },
      { verdict: 'wrong', hints: 0, auto: false, override: 3 },
      { verdict: 'exact', hints: 0, auto: true },
      { verdict: 'wrong', hints: 0, auto: true },
      { verdict: 'exact', hints: 0, auto: true },
      { verdict: 'exact', hints: 0, auto: true },
    ] as const;
    let t = D(2).getTime();
    const want: number[] = [];
    for (const [i, item] of s.queue.items.entries()) {
      if (item.kind !== 'new-library') throw new Error('mong đợi cụm mới');
      const lib = await repos.libraryRepo.get(item.libraryId);
      if (!lib) throw new Error('thiếu cụm');
      const { card } = await introduceLibraryChunk(db, lib, s.schedulers, new Date(t));
      const p = plan[i];
      if (!p) throw new Error();
      const auto = ratingFor({
        verdict: p.verdict,
        facet: 'recognize',
        hints: p.hints,
        durationMs: 5000,
        medianMs: 6000,
        stability: 0,
        state: 0,
      });
      const rating = 'override' in p ? p.override : auto;
      want.push(rating);
      t += 20_000;
      await commitReview(
        db,
        s.schedulers,
        s.settings,
        { cardId: card.id, rating, auto: p.auto, durationMs: 5000, hints: p.hints, correct: p.verdict !== 'wrong' },
        new Date(t),
      );
    }
    const logs = await db.reviewLogs.orderBy('reviewedAt').toArray();
    expect(logs.map((l) => l.rating)).toEqual(want);
    expect(want).toEqual([3, 3, 1, 2, 3, 3, 3, 1, 3, 3]);
    expect(logs.filter((l) => !l.auto)).toHaveLength(1);
    expect(logs.filter((l) => l.hints > 0).map((l) => l.rating)).toEqual([2]);

    // Cùng ngày: đã học đủ 10 cụm mới → không cho thêm; thẻ đang ở bước học (1m/10m) vẫn còn ôn tiếp
    const later = await loadSession(db, new Date(t + 15 * 60_000), { fuzz: false });
    expect(later.queue.newToday).toBe(0);
    expect(later.queue.items.every((x) => x.kind === 'review')).toBe(true);
    expect(later.queue.items.length).toBeGreaterThan(0);
  });

  it('giả lập now + 1 ngày: thẻ đến hạn xuất hiện, cụm mới tiếp tục từ cụm thứ 11', async () => {
    const s = await loadSession(db, D(2), { fuzz: false });
    const repos = makeRepos(db);
    let t = D(2).getTime();
    // Học 10 cụm, mỗi cụm qua đủ bước học 1m → 10m bằng điểm Good
    for (const item of s.queue.items) {
      if (item.kind !== 'new-library') continue;
      const lib = await repos.libraryRepo.get(item.libraryId);
      if (!lib) throw new Error();
      const { card } = await introduceLibraryChunk(db, lib, s.schedulers, new Date(t));
      for (let k = 0; k < 3; k++) {
        const cur = await repos.cardsRepo.get(card.id);
        if (!cur || cur.mem.state === 2) break;
        t = Math.max(t + 1000, cur.mem.dueAt.getTime());
        await commitReview(
          db,
          s.schedulers,
          s.settings,
          { cardId: card.id, rating: 3, auto: true, durationMs: 4000, hints: 0 },
          new Date(t),
        );
      }
    }
    const tomorrow = await loadSession(db, D(3), { fuzz: false });
    const fresh = tomorrow.queue.items.filter((x) => x.kind === 'new-library');
    // Good ở r = 0.85 sau bước học cho S ≈ 2,3 ngày → mai chưa đến hạn; cụm mới thì tiếp tục
    expect(fresh.length).toBe(7); // chỉ còn 7 cụm thư viện chưa học
    const in5 = await loadSession(db, D(7), { fuzz: false });
    expect(in5.queue.items.filter((x) => x.kind === 'review').length).toBe(10);
  });

  it('cùng một cụm thư viện giới thiệu 2 lần (2 tab) không tạo 2 note', async () => {
    const s = await loadSession(db, D(2), { fuzz: false });
    const lib = await makeRepos(db).libraryRepo.get('allow-sb-to-v');
    if (!lib) throw new Error();
    const a = await introduceLibraryChunk(db, lib, s.schedulers, D(2));
    const b = await introduceLibraryChunk(db, lib, s.schedulers, D(2));
    expect(b.card.id).toBe(a.card.id);
    expect(await db.notes.count()).toBe(1);
  });
});

describe('Thang kỹ năng chạy thật qua DB', () => {
  it('ôn recognize đến khi S ≥ 3 → tự mở thẻ cloze; quên 4 lần → cờ cứng đầu', async () => {
    const s = await loadSession(db, D(2), { fuzz: false });
    const repos = makeRepos(db);
    const lib = await repos.libraryRepo.get('allow-sb-to-v');
    if (!lib) throw new Error();
    const { note, card } = await introduceLibraryChunk(db, lib, s.schedulers, D(2));
    let t = D(2).getTime();
    let unlocked: string[] = [];
    for (let k = 0; k < 6 && unlocked.length === 0; k++) {
      const cur = await repos.cardsRepo.get(card.id);
      if (!cur) throw new Error();
      t = Math.max(t + 1000, cur.mem.dueAt.getTime());
      const r = await commitReview(
        db,
        s.schedulers,
        s.settings,
        { cardId: card.id, rating: 3, auto: true, durationMs: 4000, hints: 0 },
        new Date(t),
      );
      unlocked = r.unlocked;
    }
    expect(unlocked).toEqual(['cloze']);
    expect((await repos.cardsRepo.listByNote(note.id)).map((c) => c.facet).sort()).toEqual(['cloze', 'recognize']);
    expect((await repos.notesRepo.get(note.id))?.status).toBe('learning');

    let leech = null;
    let diagnosis = null;
    for (let k = 0; k < 12 && !leech; k++) {
      const cur = await repos.cardsRepo.get(card.id);
      if (!cur) throw new Error();
      t = Math.max(t + 1000, cur.mem.dueAt.getTime());
      // Quên khi đang ở trạng thái ôn; đúng khi đang học lại để thẻ quay về trạng thái ôn
      const rating = cur.mem.state === 2 ? 1 : 3;
      const res = await commitReview(
        db,
        s.schedulers,
        s.settings,
        { cardId: card.id, rating, auto: true, durationMs: 4000, hints: 0 },
        new Date(t),
      );
      leech = res.leech;
      diagnosis = res.diagnosis;
    }
    expect(leech).toBe('leech');
    expect((await repos.notesRepo.get(note.id))?.leech).toBe(true);
    // Quên toàn ở thẻ nhận diện → chẩn đoán "quên nghĩa"
    expect(diagnosis).toEqual({ cause: 'meaning' });
  });
});

describe('Giới hạn 3 lần sai/thẻ/ngày (đề xuất #4)', () => {
  it('thẻ đã sai 3 lần hôm nay không vào hàng đợi nữa (kể cả mở phiên mới); hôm sau quay lại', async () => {
    const s = await loadSession(db, D(2), { fuzz: false });
    const repos = makeRepos(db);
    const lib = await repos.libraryRepo.get('allow-sb-to-v');
    if (!lib) throw new Error();
    const { card } = await introduceLibraryChunk(db, lib, s.schedulers, D(2));
    let t = D(2).getTime();
    for (let k = 0; k < 3; k++) {
      t += 60_000;
      await commitReview(
        db,
        s.schedulers,
        s.settings,
        { cardId: card.id, rating: 1, auto: true, durationMs: 4000, hints: 0 },
        new Date(t),
      );
      const again = await loadSession(db, new Date(t + 30 * 60_000), { fuzz: false });
      const inQueue = again.queue.items.some((x) => x.kind === 'review' && x.cardId === card.id);
      expect(again.failsToday.get(card.id)).toBe(k + 1);
      expect(inQueue).toBe(k < 2);
    }
    const tomorrow = await loadSession(db, D(3), { fuzz: false });
    expect(tomorrow.queue.items.some((x) => x.kind === 'review' && x.cardId === card.id)).toBe(true);
  });
});
