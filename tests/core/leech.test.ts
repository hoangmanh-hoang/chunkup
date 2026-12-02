import { describe, expect, it } from 'vitest';
import seed from '../../data/seed/starter-sample.json';
import {
  confusedPairs,
  contrastDrill,
  crossedLeechMark,
  detectConfusion,
  LEECH_LAPSES,
  leechStage,
} from '../../src/core/scheduler/leech';

describe('Cụm cứng đầu (docs/03 mục 5)', () => {
  it.each([
    [0, 'ok'],
    [3, 'ok'],
    [4, 'leech'],
    [7, 'leech'],
    [8, 'suggest-suspend'],
    [20, 'suggest-suspend'],
  ] as const)('lapses = %i → %s', (lapses, stage) => {
    expect(leechStage({ lapses })).toBe(stage);
  });
  it('chỉ báo đúng lúc vừa chạm mốc 4 và 8', () => {
    expect(crossedLeechMark({ lapses: 3 }, { lapses: 4 })).toBe('leech');
    expect(crossedLeechMark({ lapses: 4 }, { lapses: 5 })).toBeNull();
    expect(crossedLeechMark({ lapses: 7 }, { lapses: 8 })).toBe('suggest-suspend');
    expect(crossedLeechMark({ lapses: 4 }, { lapses: 4 })).toBeNull();
  });
  it('ngưỡng đúng docs/03', () => {
    expect(LEECH_LAPSES).toBe(4);
  });
});

describe('Theo dõi nhầm lẫn', () => {
  const allow = seed.find((e) => e.id === 'allow-sb-to-v');
  const others = seed.map((e) => ({ key: e.id, patterns: e.match }));
  if (!allow) throw new Error('thiếu cụm allow');
  const own = { key: allow.id, patterns: allow.match };

  it('trả lời bằng một cụm khác đang học → ghi nhận cụm đó', () => {
    const wrong = seed.find((e) => e.id !== allow.id && e.examples[0]);
    const sentence = wrong?.examples[0]?.en ?? '';
    const hit = detectConfusion(sentence, own, others);
    expect(hit).not.toBeNull();
    expect(hit).not.toBe(allow.id);
  });
  it('đúng cụm của mình, hoặc sai linh tinh → không phải nhầm', () => {
    expect(detectConfusion('They allowed us to leave early.', own, others)).toBeNull();
    expect(detectConfusion('blue banana', own, others)).toBeNull();
    // Câu khớp cả cụm của mình lẫn một cụm khác: vẫn tính là đúng
    expect(
      detectConfusion('They allowed us to leave early.', own, [{ key: 'twin', patterns: own.patterns }]),
    ).toBeNull();
  });
  it('gom cặp không thứ tự, cần ≥ 2 lần', () => {
    expect(
      confusedPairs([
        ['a', 'b'],
        ['b', 'a'],
        ['a', 'c'],
        ['x', 'x'],
        ['d', 'e'],
        ['d', 'e'],
        ['d', 'e'],
      ]),
    ).toEqual([
      ['a', 'b'],
      ['d', 'e'],
    ]);
  });
  it('bài đối chiếu: 2 câu, mỗi câu một đáp án, cùng 2 lựa chọn', () => {
    const [a, b] = seed;
    if (!a || !b) throw new Error('thiếu seed');
    const drill = contrastDrill({ key: a.id, ...a }, { key: b.id, ...b }, 1);
    expect(drill).toEqual([
      { sentence: a.examples[1]?.en, answer: a.chunk, options: [a.chunk, b.chunk] },
      { sentence: b.examples[1]?.en, answer: b.chunk, options: [a.chunk, b.chunk] },
    ]);
  });
});

describe('Chẩn đoán cụm cứng đầu (đề xuất #6)', async () => {
  const { diagnoseLeech } = await import('../../src/core/scheduler/leech');
  const allow = seed.find((e) => e.id === 'allow-sb-to-v');
  const other = seed.find((e) => e.id !== 'allow-sb-to-v' && e.examples[0]);
  if (!allow || !other) throw new Error();
  const own = { key: allow.id, patterns: allow.match };
  const others = seed.map((e) => ({ key: e.id, patterns: e.match }));
  const wrongWith = other.examples[0]?.en ?? '';

  it('trả lời bằng cụm khác ≥ 2 lần → nhầm cụm', () => {
    const logs = [
      { facet: 'cloze', rating: 1, answer: wrongWith },
      { facet: 'cloze', rating: 1, answer: wrongWith },
      { facet: 'recognize', rating: 1, answer: '2' },
    ] as const;
    expect(diagnoseLeech(logs, own, others, 0)).toEqual({ cause: 'confusion', confusedWith: other.id });
  });
  it('sai chủ yếu ở nhận diện → quên nghĩa', () => {
    const logs = [
      { facet: 'recognize', rating: 1 },
      { facet: 'recognize', rating: 1 },
      { facet: 'cloze', rating: 1, answer: 'xyz' },
      { facet: 'recognize', rating: 3 },
    ] as const;
    expect(diagnoseLeech(logs, own, others, 0).cause).toBe('meaning');
  });
  it('sai chủ yếu ở tự viết, thẻ điền cụm đã bền → không dùng được', () => {
    const logs = [
      { facet: 'produce', rating: 1, answer: 'I like it.' },
      { facet: 'produce', rating: 1, answer: 'no idea' },
      { facet: 'cloze', rating: 1, answer: 'let to' },
    ] as const;
    expect(diagnoseLeech(logs, own, others, 12).cause).toBe('usage');
    // Thẻ điền cụm còn yếu thì gốc vẫn là chưa nhớ mặt chữ
    expect(diagnoseLeech(logs, own, others, 5).cause).toBe('form');
  });
  it('mặc định: quên mặt chữ', () => {
    const logs = [
      { facet: 'cloze', rating: 1, answer: 'alow' },
      { facet: 'cloze', rating: 1, answer: '' },
    ] as const;
    expect(diagnoseLeech(logs, own, others, 0).cause).toBe('form');
  });
});
