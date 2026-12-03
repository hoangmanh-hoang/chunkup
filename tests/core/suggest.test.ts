import { describe, expect, it } from 'vitest';
import seed from '../../data/seed/starter-sample.json';
import { lemmaOf, suggestChunks } from '../../src/core/chunks/suggest';

/** Vị trí ký tự của chữ `word` (lần xuất hiện đầu) trong câu */
const sel = (s: string, word: string) => {
  const i = s.indexOf(word);
  return [i, i + word.length] as const;
};
const chunks = (s: string, word: string, lib = seed) => suggestChunks(s, ...sel(s, word), lib).map((x) => x.chunk);

describe('lemmaOf', () => {
  it.each([
    ['made', 'make'],
    ['took', 'take'],
    ['dealing', 'deal'],
    ['stopped', 'stop'],
    ['carries', 'carry'],
    ['decided', 'decide'],
    ['adjustments', 'adjustment'],
    ['is', 'be'],
    ['need', 'need'],
  ])('%s → %s', (w, l) => expect(lemmaOf(w)).toBe(l));
});

describe('suggestChunks (docs/05 mục 4)', () => {
  it('cụm thư viện chứa chữ được chọn đứng đầu, kèm libraryId', () => {
    const s = 'My boss allowed me to leave early.';
    const out = suggestChunks(s, ...sel(s, 'allowed'), seed);
    expect(out[0]).toMatchObject({ libraryId: 'allow-sb-to-v', from: 'library' });
  });
  it('động từ + giới từ: deal with', () => {
    expect(chunks('She is dealing with a difficult client.', 'dealing', [])[0]).toBe('deal with');
  });
  it('tính từ + giới từ: responsible for', () => {
    expect(chunks('He is responsible for the budget.', 'responsible', [])[0]).toBe('responsible for');
  });
  it('động từ + tiểu từ: carry out', () => {
    expect(chunks('They carried out the plan.', 'carried', [])[0]).toBe('carry out');
  });
  it('động từ nhẹ + danh từ + giới từ: make some adjustments to', () => {
    expect(chunks('We made some adjustments to the schedule.', 'adjustments', [])).toContain(
      'make some adjustments to',
    );
  });
  it('bôi động từ nhẹ: take a break', () => {
    expect(chunks('Let us take a break now.', 'take', [])).toContain('take a break now');
  });
  it('đại từ tân ngữ thành sb/sth', () => {
    expect(chunks('I will look after them tomorrow.', 'look', [])[0]).toBe('look after sb');
  });
  it('luôn có nguyên chữ được chọn làm phương án cuối; chọn ngoài chữ thì rỗng', () => {
    expect(chunks('The weather is nice.', 'weather', []).at(-1)).toBe('weather');
    expect(suggestChunks('Hi there.', 2, 3)).toEqual([]);
  });
});

describe('Bôi đen đoạn dài', () => {
  it('không gợi ý bản viết thường mất số của cả đoạn', () => {
    const s = 'As of late 2026, the United States has an estimated population of about 343 million people.';
    const sel = 'As of late 2026, the United States has an estimated';
    const out = suggestChunks(s, 0, sel.length);
    expect(out.some((o) => o.chunk === 'as of late the united states has an estimated')).toBe(false);
  });
});
