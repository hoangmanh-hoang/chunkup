import { describe, expect, it } from 'vitest';
import {
  cacheKey,
  dictionaryWord,
  isFresh,
  isLookupable,
  parseFreeDictionary,
  sentenceAround,
} from '../../src/core/lookup';

const NOW = new Date('2026-12-02T08:00:00.000Z');

describe('sentenceAround', () => {
  const block = 'First sentence here. We made some adjustments to the schedule. Last one!';
  it('lấy đúng câu chứa phần bôi đen và vị trí trong câu', () => {
    const s = block.indexOf('adjustments');
    const r = sentenceAround(block, s, s + 11);
    expect(r.sentence).toBe('We made some adjustments to the schedule.');
    expect(r.sentence.slice(r.selStart, r.selEnd)).toBe('adjustments');
    expect(r.text).toBe('adjustments');
  });
  it('bôi đen vắt qua 2 câu thì lấy cả hai', () => {
    const s = block.indexOf('here');
    const r = sentenceAround(block, s, block.indexOf('made') + 4);
    expect(r.sentence).toBe('First sentence here. We made some adjustments to the schedule.');
  });
  it('bôi hụt nửa chữ thì nới ra trọn chữ', () => {
    const b = 'We have to take the weather into account before we leave.';
    const s = b.indexOf('take');
    const r = sentenceAround(b, s + 1, b.indexOf('account') + 3);
    expect(r.text).toBe('take the weather into account');
    expect(r.sentence.slice(r.selStart, r.selEnd)).toBe(r.text);
    // Chữ có nháy đơn giữ nguyên ("don't" không cắt ở "don")
    const c = "I don't mind.";
    expect(sentenceAround(c, 2, 5).text).toBe("don't");
  });
  it('gộp khoảng trắng/xuống dòng mà vẫn đúng vị trí', () => {
    const b = 'He  decided\n to   carry out the plan.';
    const s = b.indexOf('carry');
    const r = sentenceAround(b, s, s + 9);
    expect(r.sentence).toBe('He decided to carry out the plan.');
    expect(r.sentence.slice(r.selStart, r.selEnd)).toBe('carry out');
  });
  it('khối dài không dấu câu thì cắt cửa sổ quanh phần bôi đen', () => {
    const b = `${'word '.repeat(200)}target ${'word '.repeat(200)}`;
    const s = b.indexOf('target');
    const r = sentenceAround(b, s, s + 6);
    expect(r.sentence.length).toBeLessThanOrEqual(300);
    expect(r.sentence.slice(r.selStart, r.selEnd)).toBe('target');
  });
});

describe('các hàm nhỏ', () => {
  it('isLookupable / dictionaryWord', () => {
    expect(isLookupable('  ')).toBe(false);
    expect(isLookupable('123')).toBe(false);
    expect(isLookupable('carry out')).toBe(true);
    expect(isLookupable('x'.repeat(301))).toBe(false);
    expect(dictionaryWord('Adjustments')).toBe('adjustments');
    expect(dictionaryWord('carry out')).toBe('carry out');
    expect(dictionaryWord('we made some adjustments to')).toBeNull();
    expect(dictionaryWord('e.g.')).toBeNull();
  });
  it('parseFreeDictionary: IPA + tối đa 4 nghĩa', () => {
    const json = [
      {
        phonetics: [{ text: '' }, { text: '/əˈdʒʌstmənt/' }],
        meanings: [
          {
            partOfSpeech: 'noun',
            definitions: [{ definition: 'a small change' }, { definition: 'b' }, { definition: 'c' }],
          },
          { partOfSpeech: 'verb', definitions: [{ definition: 'd' }, { definition: 'e' }] },
          { partOfSpeech: 'adj', definitions: [{ definition: 'f' }] },
        ],
      },
    ];
    const r = parseFreeDictionary(json);
    expect(r.ipa).toBe('/əˈdʒʌstmənt/');
    expect(r.senses.map((s) => s.defEn)).toEqual(['a small change', 'b', 'd', 'e']);
    expect(parseFreeDictionary({ title: 'No Definitions Found' })).toEqual({ senses: [] });
  });
  it('cache 30 ngày; ngày hỏng hoặc ở tương lai thì coi như hết hạn', () => {
    const at = (d: number) => ({ at: new Date(NOW.getTime() - d * 86_400_000).toISOString(), value: 1 });
    expect(isFresh(at(29), NOW)).toBe(true);
    expect(isFresh(at(30), NOW)).toBe(false);
    expect(isFresh(at(-1), NOW)).toBe(false);
    expect(isFresh({ at: 'x', value: 1 }, NOW)).toBe(false);
    expect(isFresh(undefined, NOW)).toBe(false);
    expect(cacheKey({ text: 'Run', sentence: 'We run.' }, 'free')).toBe('lk:free:run|We run.');
  });
});
