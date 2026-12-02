import { describe, expect, it } from 'vitest';
import libA from '../../data/library/A-A2.json';
import seed from '../../data/seed/starter-sample.json';
import { contrastPairs, orderNewChunks } from '../../src/core/library/roadmap';
import { buildDailyQueue } from '../../src/core/queue';
import { makeSchedulers } from '../../src/core/scheduler';
import { libraryChunkSchema } from '../../src/core/schemas';
import { DEFAULT_SETTINGS } from '../../src/core/settings';

const lib = [...seed, ...libA].map((e) => libraryChunkSchema.parse(e));

describe('Lộ trình cụm mới (docs/04 mục 6)', () => {
  it('gói A trước; trong cùng gói + cấp thì theo thứ hạng tần suất', () => {
    const order = orderNewChunks(lib, []);
    const firstB = order.findIndex((c) => c.pack === 'B');
    expect(order.slice(0, firstB).every((c) => c.pack === 'A')).toBe(true);
    const aA2 = order.filter((c) => c.pack === 'A' && c.level === 'A2').map((c) => c.freq_rank ?? 1e9);
    expect(aA2).toEqual([...aA2].sort((x, y) => x - y));
  });
  it('chủ đề ưu tiên lên trước, giữ thứ tự gốc trong mỗi nhóm', () => {
    const order = orderNewChunks(lib, ['academic']);
    const k = order.findIndex((c) => !c.topics.includes('academic'));
    expect(k).toBeGreaterThan(0);
    expect(order.slice(k).some((c) => c.topics.includes('academic'))).toBe(false);
  });
  it('cặp dễ nhầm lấy từ contrast', () => {
    const a = {
      ...lib[0],
      id: 'a',
      chunk: 'say something',
      contrast: [
        {
          chunk: 'Tell someone',
          meaning_vi: 'x',
          example: { en: 'Tell him the truth now.', vi: 'Nói thật với anh ấy.' },
        },
      ],
    };
    const b = { ...lib[1], id: 'b', chunk: 'tell someone' };
    expect(contrastPairs([a, b] as never)).toEqual([['a', 'b']]);
    expect(contrastPairs(lib).every(([x, y]) => x !== y)).toBe(true);
  });
  it('trong hàng đợi: hai cụm dễ nhầm không cùng ngày', async () => {
    const s = await makeSchedulers(DEFAULT_SETTINGS, { fuzz: false });
    const a = {
      ...lib[0],
      id: 'a',
      chunk: 'say something',
      contrast: [
        {
          chunk: 'tell someone',
          meaning_vi: 'x',
          example: { en: 'Tell him the truth now.', vi: 'Nói thật với anh ấy.' },
        },
      ],
    };
    const b = { ...lib[1], id: 'b', chunk: 'tell someone' };
    const third = lib[2];
    if (!third) throw new Error();
    const q = buildDailyQueue({
      now: new Date(2026, 11, 2, 9),
      settings: DEFAULT_SETTINGS,
      cards: [],
      retrievability: (f, m, n) => s[f].retrievability(m, n),
      msPerReview: { recognize: 6000, cloze: 10000, produce: 21500 },
      libraryCandidates: [a, b, third].map((c) => ({ libraryId: c.id, topics: c.topics ?? [] })),
      confusedPairs: contrastPairs([a, b] as never),
    });
    const ids = q.items.map((x) => (x.kind === 'new-library' ? x.libraryId : ''));
    expect(ids).toContain('a');
    expect(ids).not.toContain('b');
  });
});
