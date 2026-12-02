import { describe, expect, it } from 'vitest';
import seed from '../../data/seed/starter-sample.json';
import { chunkedMatchesSentence, joinChunks, splitChunks } from '../../src/core/text/chunks';

describe('splitChunks — tách câu theo cụm', () => {
  it('tách đúng 3 cụm và bỏ khoảng trắng thừa', () => {
    expect(splitChunks('The manager |  allows staff | to listen to music.')).toEqual([
      'The manager',
      'allows staff',
      'to listen to music.',
    ]);
  });

  it('bỏ cụm rỗng khi có " | " thừa', () => {
    expect(splitChunks(' | It takes me || thirty minutes | ')).toEqual(['It takes me', 'thirty minutes']);
  });

  it('câu không có dấu | thì trả về 1 cụm', () => {
    expect(splitChunks('This book is worth reading.')).toEqual(['This book is worth reading.']);
  });

  it('joinChunks ghép lại thành câu thường', () => {
    expect(joinChunks(['I look forward to', 'hearing from you.'])).toBe('I look forward to hearing from you.');
  });
});

describe('Dữ liệu mẫu (17 cụm) — trường chunked khớp câu gốc', () => {
  // Cùng luật với tools/validate_library.py: bỏ " | " phải ra đúng câu en
  const examples = seed.flatMap((entry) =>
    entry.examples.map((ex) => ({ id: entry.id, en: ex.en, chunked: ex.chunked })),
  );

  it('có đủ 17 cụm và 51 câu ví dụ', () => {
    expect(seed).toHaveLength(17);
    expect(examples).toHaveLength(51);
  });

  it.each(examples)('$id: "$en"', ({ en, chunked }) => {
    expect(chunked).toBeDefined();
    expect(chunkedMatchesSentence(chunked ?? '', en)).toBe(true);
  });
});
