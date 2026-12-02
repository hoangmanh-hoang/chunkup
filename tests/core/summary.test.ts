import { describe, expect, it } from 'vitest';
import { leveledUp, summarize, XP } from '../../src/core/session/summary';

describe('Tổng kết phiên (docs/07 mục 5)', () => {
  it('XP như nhau +10 cho mọi điểm: không thưởng việc tự chấm dễ', () => {
    expect(XP).toEqual({ 1: 10, 2: 10, 3: 10, 4: 10 });
  });
  it('đếm đúng/sai, phút, XP, cụm lên cấp', () => {
    const s = summarize([
      { rating: 3, durationMs: 30_000, levelBefore: 0, levelAfter: 1, chunk: 'a', isNew: true },
      { rating: 1, durationMs: 30_000, levelBefore: 1, levelAfter: 1, chunk: 'b', isNew: false },
      { rating: 4, durationMs: 60_000, levelBefore: 5, levelAfter: 'mastered', chunk: 'c', isNew: false },
      { rating: 2, durationMs: 0, levelBefore: 2, levelAfter: 2, chunk: 'd', isNew: false },
    ]);
    expect(s).toMatchObject({ reviews: 4, correct: 3, wrong: 1, newChunks: 1, minutes: 2, xp: 40 });
    expect(s.levelUps.map((l) => l.chunk)).toEqual(['a', 'c']);
  });
  it('nhớ như in cao hơn cấp 5', () => {
    expect(leveledUp(5, 'mastered')).toBe(true);
    expect(leveledUp('mastered', 5)).toBe(false);
  });
});
