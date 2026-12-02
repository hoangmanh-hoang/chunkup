import { describe, expect, it } from 'vitest';
import seed from '../../data/seed/starter-sample.json';
import { libraryChunkSchema } from '../../src/core/schemas';
import {
  blankedSentence,
  buildPrompt,
  clozeHint,
  contentFromLibrary,
  contentFromNote,
  derivePatterns,
  evaluate,
  locateChunk,
  pickDistractors,
  pickExample,
  shuffle,
  variationsToShow,
} from '../../src/core/session/prompt';
import type { Note } from '../../src/core/types';

const lib = seed.map((e) => libraryChunkSchema.parse(e));
const allow = lib.find((c) => c.id === 'allow-sb-to-v');
if (!allow) throw new Error('thiếu cụm allow');
const content = contentFromLibrary(allow);
const pool = lib.map((c) => ({ meaningVi: c.meaning_vi_chunk, topics: c.topics, level: c.level }));
const rngOf = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

describe('Đục lỗ đúng từ cố định của khung cụm', () => {
  it('"allows … to": đục allow và to, giữ tân ngữ và động từ', () => {
    const s = 'The manager allows staff to listen to music.';
    const loc = locateChunk(s, content);
    expect(loc?.words.map((w) => s.slice(w.start, w.end))).toEqual(['allows', 'to']);
    expect(s.slice(loc?.whole.start, loc?.whole.end)).toBe('allows staff to listen');
    expect(blankedSentence(s, loc?.words ?? [])).toBe('The manager ______ staff ___ listen to music.');
  });
  it('chữ viết tắt: đục cả chữ gốc', () => {
    const s = "My parents didn't allow me to stay out late.";
    const loc = locateChunk(s, content);
    expect(loc?.words.map((w) => s.slice(w.start, w.end))).toEqual(['allow', 'to']);
  });
  it.each(lib.flatMap((c) => c.examples.map((e) => [c.id, e.en] as const)))(
    '%s: "%s" luôn đục được ít nhất 1 từ',
    (id, en) => {
      const c = lib.find((x) => x.id === id);
      if (!c) throw new Error(id);
      const loc = locateChunk(en, contentFromLibrary(c));
      expect(loc?.words.length).toBeGreaterThan(0);
    },
  );
});

describe('Câu hỏi 3 loại thẻ', () => {
  it('recognize: 4 lựa chọn khác nhau, có đúng 1 nghĩa đúng, cụm được tô', () => {
    const p = buildPrompt({ facet: 'recognize', content, distractorPool: pool, rng: rngOf(1) });
    if (p.facet !== 'recognize') throw new Error();
    expect(new Set(p.options).size).toBe(4);
    expect(p.options[p.answerIdx]).toBe(allow.meaning_vi_chunk);
    expect(p.highlight).not.toBeNull();
    expect(evaluate(p, p.answerIdx)).toBe('exact');
    expect(evaluate(p, (p.answerIdx + 1) % 4)).toBe('wrong');
  });
  it('cloze: đáp án đúng là các từ bị đục; khoảng 50% lượt là nghe-điền', () => {
    const p = buildPrompt({ facet: 'cloze', content, distractorPool: pool, rng: rngOf(2) });
    if (p.facet !== 'cloze') throw new Error();
    expect(evaluate(p, p.answer)).toBe('exact');
    expect(evaluate(p, 'let to')).toBe('wrong');
    const rng = rngOf(7); // một chuỗi ngẫu nhiên chung cho cả 400 lượt
    const listens = Array.from({ length: 400 }, () =>
      buildPrompt({ facet: 'cloze', content, distractorPool: pool, rng }),
    ).filter((x) => x.facet === 'cloze' && x.listen).length;
    expect(listens).toBeGreaterThan(150);
    expect(listens).toBeLessThan(250);
  });
  it('produce: đề là câu tiếng Việt + khung câu; chấm theo câu mẫu', () => {
    const p = buildPrompt({ facet: 'produce', content, distractorPool: pool, rng: rngOf(3) });
    if (p.facet !== 'produce') throw new Error();
    expect(p.vi).toBe(allow.examples[0]?.vi);
    expect(p.pattern).toBe('allow + O + to V');
    expect(evaluate(p, allow.examples[0]?.en ?? '')).toBe('exact');
  });
  it('xoay vòng câu ví dụ: không lặp câu của lượt trước', () => {
    expect(pickExample(content, undefined)).toBe(0);
    expect(pickExample(content, 0)).toBe(1);
    expect(pickExample(content, 2)).toBe(0);
  });
});

describe('Nghĩa nhiễu', () => {
  it('không trùng nghĩa đúng, không trùng nhau, ưu tiên cùng chủ đề', () => {
    for (let k = 0; k < 30; k++) {
      const d = pickDistractors(content, pool, rngOf(k));
      expect(d).toHaveLength(3);
      expect(new Set(d).size).toBe(3);
      expect(d).not.toContain(allow.meaning_vi_chunk);
    }
  });
  it('kho ít thì trả ít hơn, không lặp', () => {
    expect(pickDistractors(content, pool.slice(0, 2), rngOf(1)).length).toBeLessThanOrEqual(2);
  });
  it('shuffle giữ đủ phần tử', () => {
    expect(shuffle([1, 2, 3, 4, 5], rngOf(9)).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('Cụm sổ tay (không có mẫu match)', () => {
  it('suy mẫu từ tên cụm', () => {
    expect(derivePatterns('remind someone of something')).toEqual(['remind [1-3] of [1-3]']);
    expect(derivePatterns('look forward to doing something')).toEqual(['look forward to [V-ing] [1-3]']);
    expect(derivePatterns('make a decision')).toEqual(['make a decision']);
    expect(derivePatterns('someone')).toEqual([]);
  });
  it('dựng được thẻ cloze cho cụm tự lưu từ web', () => {
    const note: Note = {
      id: '3b241101-e2bb-4255-8caf-4136c566a962',
      origin: 'notebook',
      chunk: 'make an adjustment to something',
      meaningVi: 'điều chỉnh cái gì',
      examples: [
        { en: 'We need to make an adjustment to the plan.', vi: 'Ta cần điều chỉnh kế hoạch.', origin: 'web' },
      ],
      tags: ['web'],
      status: 'new',
      leech: false,
      createdAt: '2026-12-02T08:00:00.000Z',
      updatedAt: '2026-12-02T08:00:00.000Z',
    };
    const p = buildPrompt({ facet: 'cloze', content: contentFromNote(note), distractorPool: pool, rng: rngOf(4) });
    if (p.facet !== 'cloze') throw new Error();
    expect(p.answer).toBe('make an adjustment to');
  });
});

describe('Gợi ý', () => {
  it('lần 1: chữ cái đầu; lần 2: nửa đầu', () => {
    expect(clozeHint('allows to', 1)).toBe('a····· t·');
    expect(clozeHint('allows to', 2)).toBe('all··· t·');
  });
});

describe('Câu biến đổi hiện sau khi lật thẻ', () => {
  it('ưu tiên phủ định, bị động; nhãn khác xếp sau', () => {
    const v = (label: string) => ({ label, en: label, vi: label }) as never;
    const c = { ...content, variations: [v('rút gọn'), v('phủ định'), v('quá khứ'), v('bị động')] };
    expect(variationsToShow(c).map((x: { label: string }) => x.label)).toEqual(['phủ định', 'bị động']);
    const d = { ...content, variations: [v('rút gọn'), v('chủ ngữ khác'), v('câu hỏi')] };
    expect(variationsToShow(d).map((x: { label: string }) => x.label)).toEqual(['câu hỏi', 'rút gọn']);
  });
});
