import { describe, expect, it } from 'vitest';
import {
  buildDailyQueue,
  interleave,
  newCountFor,
  type QueueCard,
  type QueueInput,
  requeueAfterFail,
  studyDay,
} from '../../src/core/queue';
import { makeSchedulers } from '../../src/core/scheduler';
import { DEFAULT_SETTINGS } from '../../src/core/settings';
import type { Facet } from '../../src/core/types';

const sch = await makeSchedulers(DEFAULT_SETTINGS, { fuzz: false });
// Giờ máy (không phải UTC): ngày học tính theo giờ địa phương
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);
const NOW = at(2, 20);
const MS: Record<Facet, number> = { recognize: 6000, cloze: 10_000, produce: 21_500 };

let seq = 0;
/** Thẻ đã ôn `ago` ngày trước với Good, độ bền đặt sẵn để điều khiển R và hạn */
function card(
  noteId: string,
  facet: Facet,
  opts: { s?: number; dueIn?: number; reps?: number; topics?: string[] } = {},
): QueueCard {
  const base = sch[facet].review(sch[facet].newCard(at(1, 9)), 3, at(1, 9)).card;
  const mem = {
    ...base,
    state: 2 as const,
    stability: opts.s ?? 5,
    reps: opts.reps ?? 3,
    dueAt: new Date(NOW.getTime() + (opts.dueIn ?? -1) * 86_400_000),
  };
  return { cardId: `c${seq++}`, noteId, facet, mem, topics: opts.topics ?? [`t${seq}`], origin: 'library' };
}
const fresh = (noteId: string, origin: 'library' | 'notebook' = 'notebook'): QueueCard => ({
  cardId: `n${seq++}`,
  noteId,
  facet: 'recognize',
  mem: sch.recognize.newCard(at(1, 9)),
  topics: ['daily'],
  origin,
});
const input = (patch: Partial<QueueInput> = {}): QueueInput => ({
  now: NOW,
  settings: DEFAULT_SETTINGS,
  cards: [],
  retrievability: (f, mem, now) => sch[f].retrievability(mem, now),
  msPerReview: MS,
  libraryCandidates: [],
  ...patch,
});

describe('Ngày học bắt đầu 4:00 (docs/03 mục 6, 11)', () => {
  it('23:59 và 03:59 hôm sau là cùng một ngày; 04:00 sang ngày mới', () => {
    expect(studyDay(at(2, 23, 59), 4).key).toBe('2026-12-02');
    expect(studyDay(at(3, 3, 59), 4).key).toBe('2026-12-02');
    expect(studyDay(at(3, 4, 0), 4).key).toBe('2026-12-03');
  });
  it('ranh giới ngày đúng 4:00, qua cả đầu tháng/đầu năm', () => {
    expect(studyDay(new Date(2027, 0, 1, 2), 4)).toMatchObject({
      key: '2026-12-31',
      start: new Date(2026, 11, 31, 4),
      end: new Date(2027, 0, 1, 4),
    });
  });
  it('thẻ hạn 03:30 sáng mai vẫn ôn hôm nay; hạn 04:00 thì để mai', () => {
    const a = card('A', 'cloze');
    a.mem = { ...a.mem, dueAt: at(3, 3, 30) };
    const b = card('B', 'cloze');
    b.mem = { ...b.mem, dueAt: at(3, 4, 0) };
    expect(buildDailyQueue(input({ cards: [a, b] })).items.map((x) => x.kind === 'review' && x.noteId)).toEqual(['A']);
  });
});

describe('Bộ điều tiết (docs/03 mục 7, 11)', () => {
  it('F ≥ B → 0 cụm mới; F ≤ 0.7B → newCap; ở giữa giảm tuyến tính', () => {
    expect(newCountFor(30, 30, 10)).toBe(0);
    expect(newCountFor(45, 30, 10)).toBe(0);
    expect(newCountFor(21, 30, 10)).toBe(10);
    expect(newCountFor(0, 30, 10)).toBe(10);
    expect(newCountFor(25.5, 30, 10)).toBe(5);
  });
  it('trong hàng đợi: tải cao thì không có cụm mới', () => {
    // Thẻ produce: 21,5 giây × 1,3 dự phòng ≈ 0,47 phút → 70 note ≈ 32,6 phút > ngân sách 30
    const heavy = Array.from({ length: 70 }, (_, i) => card(`H${i}`, 'produce'));
    const q = buildDailyQueue(input({ cards: heavy, libraryCandidates: [{ libraryId: 'x', topics: [] }] }));
    expect(q.forecastMin).toBeGreaterThan(30);
    expect(q.newToday).toBe(0);
    expect(q.items.some((x) => x.kind === 'new-library')).toBe(false);
  });
  it('đã học vài cụm mới hôm nay thì chỉ cho thêm phần còn lại', () => {
    const lib = Array.from({ length: 20 }, (_, i) => ({ libraryId: `L${i}`, topics: [] }));
    expect(buildDailyQueue(input({ libraryCandidates: lib, newIntroducedToday: 7 })).newToday).toBe(3);
    expect(buildDailyQueue(input({ libraryCandidates: lib, newIntroducedToday: 12 })).newToday).toBe(0);
  });
});

describe('Luật anh em (docs/03 mục 2.3, 11)', () => {
  it('không bao giờ có 2 thẻ cùng note; giữ thẻ có R thấp nhất', () => {
    const weak = card('N', 'cloze', { s: 1 });
    const strong = card('N', 'recognize', { s: 50 });
    const q = buildDailyQueue(input({ cards: [strong, weak, card('M', 'produce')] }));
    const notes = q.items.flatMap((x) => (x.kind === 'new-library' ? [] : [x.noteId]));
    expect(new Set(notes).size).toBe(notes.length);
    expect(q.items.find((x) => x.kind === 'review' && x.noteId === 'N')).toMatchObject({ cardId: weak.cardId });
  });
  it('ngẫu nhiên 200 lần: vẫn không trùng note', () => {
    let s = 1;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let k = 0; k < 200; k++) {
      const cards = Array.from({ length: 30 }, () =>
        card(
          `N${Math.floor(rnd() * 10)}`,
          (['recognize', 'cloze', 'produce'] as const)[Math.floor(rnd() * 3)] ?? 'cloze',
          {
            s: 1 + rnd() * 40,
            dueIn: rnd() * 2 - 1.5,
          },
        ),
      );
      const notes = buildDailyQueue(input({ cards })).items.flatMap((x) => (x.kind === 'review' ? [x.noteId] : []));
      expect(new Set(notes).size).toBe(notes.length);
    }
  });
  it('note đã ôn hôm nay: kỹ năng khác dời sang mai, trừ thẻ đang ở bước học trong ngày', () => {
    const other = card('N', 'cloze');
    const learning = card('N', 'recognize');
    learning.mem = { ...learning.mem, state: 1 };
    const q = buildDailyQueue(input({ cards: [other, learning], reviewedTodayNoteIds: new Set(['N']) }));
    expect(q.items.map((x) => x.kind === 'review' && x.cardId)).toEqual([learning.cardId]);
  });
});

describe('Thứ tự & giải cứu', () => {
  it('sắp quên nhất lên trước (R tăng dần)', () => {
    const cards = [card('A', 'cloze', { s: 30 }), card('B', 'cloze', { s: 2 }), card('C', 'cloze', { s: 8 })];
    const rs = buildDailyQueue(input({ cards })).items.map((x) => (x.kind === 'review' ? x.r : 0));
    // Trộn xen kẽ chỉ đổi chỗ khi khác kỹ năng/chủ đề; ở đây cùng kỹ năng nên giữ đúng thứ tự R
    expect(rs).toEqual([...rs].sort((a, b) => a - b));
  });
  it('quá 1,5 × ngân sách: cắt, phần dư dời sang ngày sau, không mất thẻ nào', () => {
    const cards = Array.from({ length: 200 }, (_, i) => card(`P${i}`, 'produce', { s: 1 + (i % 50) }));
    const q = buildDailyQueue(input({ cards }));
    const reviewMin = (q.items.length * 21_500 * 1.3) / 60_000;
    expect(reviewMin).toBeLessThanOrEqual(45);
    expect(q.items.length + q.deferredCardIds.length).toBe(200);
    // Thẻ bị dời là những thẻ "khoẻ" nhất (R cao)
    const kept = new Set(q.items.map((x) => (x.kind === 'review' ? x.cardId : '')));
    const r = (c: QueueCard) => sch.produce.retrievability(c.mem, NOW);
    const maxKept = Math.max(...cards.filter((c) => kept.has(c.cardId)).map(r));
    const minDeferred = Math.min(...cards.filter((c) => q.deferredCardIds.includes(c.cardId)).map(r));
    expect(maxKept).toBeLessThanOrEqual(minDeferred);
  });
});

describe('Cụm mới (docs/03 mục 6 bước 6)', () => {
  it('sổ tay trước thư viện; đủ newCap thì dừng', () => {
    const lib = Array.from({ length: 20 }, (_, i) => ({ libraryId: `L${i}`, topics: ['office'] }));
    const q = buildDailyQueue(input({ cards: [fresh('S1'), fresh('S2')], libraryCandidates: lib }));
    expect(q.newToday).toBe(10);
    const fresh_ = q.items.filter((x) => x.kind !== 'review');
    expect(fresh_).toHaveLength(10);
    expect(fresh_.filter((x) => x.kind === 'new-note')).toHaveLength(2);
  });
  it('cụm sổ tay được ưu tiên hơn cụm thư viện đã tạo note nhưng chưa học', () => {
    const lib = fresh('LIB', 'library');
    const own = fresh('OWN', 'notebook');
    const q = buildDailyQueue(input({ cards: [lib, own], settings: { ...DEFAULT_SETTINGS, newCap: 1 } }));
    expect(q.items.map((x) => x.kind === 'new-note' && x.noteId)).toEqual(['OWN']);
  });
  it('không giới thiệu 2 cụm hay nhầm trong cùng ngày', () => {
    const lib = ['A', 'B', 'C'].map((id) => ({ libraryId: id, topics: [] }));
    const q = buildDailyQueue(input({ libraryCandidates: lib, confusedPairs: [['A', 'B']] }));
    const ids = q.items.map((x) => (x.kind === 'new-library' ? x.libraryId : ''));
    expect(ids).toContain('A');
    expect(ids).not.toContain('B');
    expect(ids).toContain('C');
  });
  it('kỹ năng vừa mở khoá của cụm đã học là thẻ ôn, không chiếm chỗ cụm mới', () => {
    const learned = card('N', 'recognize', { s: 40, dueIn: 30 });
    const unlocked = { ...fresh('N', 'library'), facet: 'cloze' as const };
    const lib = Array.from({ length: 20 }, (_, i) => ({ libraryId: `L${i}`, topics: [] }));
    const q = buildDailyQueue(input({ cards: [learned, unlocked], libraryCandidates: lib }));
    expect(q.items.filter((x) => x.kind === 'new-library')).toHaveLength(10);
    expect(q.items.find((x) => x.kind === 'review')).toMatchObject({ cardId: unlocked.cardId, r: 0 });
    expect(q.items.some((x) => x.kind === 'new-note')).toBe(false);
  });
  it('thẻ mới chưa ôn không bị tính là thẻ đến hạn', () => {
    const q = buildDailyQueue(input({ cards: [fresh('S1')], settings: { ...DEFAULT_SETTINGS, newCap: 0 } }));
    expect(q.items).toEqual([]);
  });
});

describe('Trộn xen kẽ (bước 7)', () => {
  const it_ = (facet: Facet, topic: string, id: string) => ({ facet, topics: [topic], id });
  it('tránh 2 thẻ liền nhau cùng kỹ năng hoặc cùng chủ đề khi có lựa chọn', () => {
    const out = interleave([
      it_('cloze', 'office', 'a'),
      it_('cloze', 'office', 'b'),
      it_('recognize', 'daily', 'c'),
      it_('cloze', 'travel', 'd'),
    ]);
    expect(out.map((x) => x.id)).toEqual(['a', 'c', 'b', 'd']);
  });
  it('không mất, không lặp phần tử', () => {
    const items = Array.from({ length: 40 }, (_, i) =>
      it_((['cloze', 'produce'] as const)[i % 2] ?? 'cloze', `t${i % 3}`, `x${i}`),
    );
    expect(
      interleave(items)
        .map((x) => x.id)
        .sort(),
    ).toEqual(items.map((x) => x.id).sort());
  });
  it('không đẩy thẻ đầu xuống quá cửa sổ 4', () => {
    const items = [it_('cloze', 'a', '0'), ...Array.from({ length: 10 }, (_, i) => it_('cloze', 'a', `${i + 1}`))];
    expect(interleave(items).map((x) => x.id)).toEqual(items.map((x) => x.id));
  });
});

describe('Trong phiên: thẻ sai quay lại sau 3–5 thẻ', () => {
  it('chèn đúng vị trí, cuối hàng thì đặt ở cuối', () => {
    expect(requeueAfterFail(['a', 'b', 'c', 'd', 'e', 'f'], 0, 3)).toEqual(['a', 'b', 'c', 'd', 'a', 'e', 'f']);
    expect(requeueAfterFail(['a', 'b'], 1, 5)).toEqual(['a', 'b', 'b']);
  });
});
