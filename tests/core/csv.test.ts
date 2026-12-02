import { describe, expect, it } from 'vitest';
import { parseCsvRecords, parseNotebookCsv } from '../../src/core/notebook/csv';

describe('CSV sổ tay', () => {
  it('ngoặc kép, dấu phẩy và xuống dòng trong ô, "" thành "', () => {
    expect(parseCsvRecords('a,"b, c","d ""e""\nf"\r\n1,2,3')).toEqual([
      ['a', 'b, c', 'd "e"\nf'],
      ['1', '2', '3'],
    ]);
  });
  it('có tiêu đề (đổi thứ tự cột, BOM, dấu ;)', () => {
    const r = parseNotebookCsv('﻿sentence;chunk;meaning_vi\nI gave up smoking.;give up;từ bỏ\n');
    expect(r).toEqual({ rows: [{ chunk: 'give up', meaningVi: 'từ bỏ', sentence: 'I gave up smoking.' }], errors: [] });
  });
  it('không tiêu đề: theo thứ tự chunk, meaning_vi, sentence; thiếu cột thì để trống', () => {
    expect(parseNotebookCsv('look after,chăm sóc\n').rows).toEqual([
      { chunk: 'look after', meaningVi: 'chăm sóc', sentence: '' },
    ]);
  });
  it('báo lỗi theo số dòng: thiếu cụm, trùng, quá dài', () => {
    const r = parseNotebookCsv(`chunk,meaning_vi\n,x\ngive up,a\nGive up,b\n${'a'.repeat(81)},c\nok,d`);
    expect(r.rows.map((x) => x.chunk)).toEqual(['give up', 'ok']);
    expect(r.errors.map((e) => e.line)).toEqual([2, 4, 5]);
  });
});
