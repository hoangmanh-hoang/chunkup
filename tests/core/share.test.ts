import { describe, expect, it } from 'vitest';
import { cleanShared } from '../../src/core/lookup/share';

describe('Chữ chia sẻ sang bản web', () => {
  it('bỏ ngoặc kép và link mà Chrome Android thêm vào', () => {
    expect(cleanShared({ text: '"has an estimated population"\nhttps://example.com/a?b=1' })).toBe(
      'has an estimated population',
    );
    expect(cleanShared({ text: '“take into account”' })).toBe('take into account');
  });
  it('chữ nằm ở title khi text chỉ có link', () => {
    expect(cleanShared({ title: 'look forward to', text: 'https://x.y', url: 'https://x.y' })).toBe('look forward to');
  });
  it('gộp khoảng trắng, giữ dấu nháy trong từ', () => {
    expect(cleanShared({ text: "  I don't\n  know  " })).toBe("I don't know");
  });
  it('không có gì thì rỗng', () => {
    expect(cleanShared({})).toBe('');
  });
});
