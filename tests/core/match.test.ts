import { describe, expect, it } from 'vitest';
import seed from '../../data/seed/starter-sample.json';
import { findMatch, forms, parsePattern, sentenceMatches, tokenize, tokenToWord } from '../../src/core/chunks/match';
import fixture from '../fixtures/match-python.json';

describe('Bản TS cho CÙNG kết quả với tools/validate_library.py', () => {
  it.each(Object.entries(fixture.tokenize))('tokenize: %s', (sentence, toks) => {
    expect(tokenize(sentence)).toEqual(toks);
  });
  it.each(Object.entries(fixture.forms))('forms(%s)', (lemma, list) => {
    expect([...forms(lemma)].sort()).toEqual(list);
  });
  it.each(seed.map((e) => [e.id, e.match] as const))('%s: khớp đúng tập câu như Python', (id, patterns) => {
    const want = (fixture.matches as Record<string, string[]>)[id];
    expect(fixture.sentences.filter((s) => sentenceMatches(s, patterns))).toEqual(want);
  });
  it.each(fixture.probes as [string, string, boolean][])('dò: "%s" ~ %s → %s', (sentence, pattern, want) => {
    expect(sentenceMatches(sentence, [pattern])).toBe(want);
  });
  it('bảng đối chiếu không rỗng và đủ 17 mục', () => {
    expect(Object.keys(fixture.matches)).toHaveLength(17);
    expect(fixture.sentences.length).toBeGreaterThan(100);
  });
  it('bảng đối chiếu còn mới: đúng tập câu của dữ liệu mẫu hiện tại', () => {
    // Đỏ ở đây nghĩa là đã sửa starter-sample.json → chạy lại: python tools/xuat_match_fixture.py
    const now = new Set<string>();
    for (const e of seed) {
      for (const x of e.examples) now.add(x.en);
      for (const x of e.variations) now.add(x.en);
      for (const c of e.contrast ?? []) now.add(c.example.en);
      for (const c of e.common_errors ?? []) {
        now.add(c.wrong);
        now.add(c.right);
      }
    }
    expect([...now].sort()).toEqual([...fixture.sentences].sort());
  });
});

describe('Mọi câu ví dụ của thư viện đều khớp mẫu của chính nó', () => {
  it.each(seed.flatMap((e) => e.examples.map((x) => [e.id, x.en, e.match] as const)))('%s: %s', (_id, en, m) => {
    expect(sentenceMatches(en, m)).toBe(true);
  });
});

describe('Chi tiết', () => {
  it('findMatch trả đúng khoảng từ', () => {
    expect(findMatch('My parents didn\u2019t allow me to stay out late.', ['allow [1-3] to [V]'])).toEqual({
      pattern: 0,
      start: 4, // my parents did not | allow me to stay
      end: 8,
      words: [4, 6], // allow, to
    });
  });
  it('mẫu sai cú pháp thì báo lỗi rõ', () => {
    expect(() => parsePattern('allow [x] to')).toThrow("mẫu match không hợp lệ: '[x]'");
  });
});

describe('Ánh xạ token → chữ gốc (để đục lỗ thẻ cloze)', () => {
  it.each(fixture.sentences)('%s', (sentence) => {
    const map = tokenToWord(sentence);
    expect(map).not.toBeNull();
    // Ghép lại token của từng chữ phải ra đúng tokenize cả câu
    expect(map?.words.flatMap((w) => w.tokens)).toEqual(tokenize(sentence));
  });
  it('chữ viết tắt là một chữ gốc nhưng nhiều token', () => {
    const map = tokenToWord("My parents didn't allow me.");
    expect(map?.words.map((w) => w.text)).toEqual(['My', 'parents', "didn't", 'allow', 'me']);
    expect(map?.owner).toEqual([0, 1, 2, 2, 3, 4]);
  });
});
