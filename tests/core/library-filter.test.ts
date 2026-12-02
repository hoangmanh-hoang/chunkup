import { describe, expect, it } from 'vitest';
import seed from '../../data/seed/starter-sample.json';
import { countByStatus, filterLibrary, foldVi, type LibraryItem } from '../../src/core/library/filter';
import { libraryChunkSchema } from '../../src/core/schemas';

const lib = seed.map((e) => libraryChunkSchema.parse(e));
const items: LibraryItem[] = lib.map((chunk, i) => ({
  chunk,
  status: i === 0 ? 'learning' : i === 1 ? 'known' : 'new',
  level: i === 0 ? 1 : null,
}));

describe('Tìm kiếm không phân biệt dấu', () => {
  it('foldVi', () => {
    expect(foldVi('Cho PHÉP  ai làm gì')).toBe('cho phep ai lam gi');
    expect(foldVi('Đưa ra quyết định')).toBe('dua ra quyet dinh');
  });
  it('gõ không dấu vẫn ra nghĩa có dấu; nhiều từ thì phải có đủ', () => {
    const r = filterLibrary(items, { text: 'cho phep' });
    expect(r.map((x) => x.chunk.id)).toContain('allow-sb-to-v');
    expect(filterLibrary(items, { text: 'allow music' }).map((x) => x.chunk.id)).toEqual(['allow-sb-to-v']);
    expect(filterLibrary(items, { text: 'zzzz' })).toEqual([]);
  });
  it('tìm theo câu ví dụ', () => {
    expect(filterLibrary(items, { text: 'edit maps online' }).map((x) => x.chunk.id)).toEqual(['allow-sb-to-v']);
  });
});

describe('Lọc', () => {
  it('theo gói / cấp / chủ đề / trạng thái, kết hợp được', () => {
    const want = lib.filter((c) => c.pack === 'A' && c.topics.includes('office')).length;
    expect(filterLibrary(items, { pack: 'A', topic: 'office' })).toHaveLength(want);
    expect(filterLibrary(items, { status: 'known' })).toHaveLength(1);
    expect(filterLibrary(items, { level: 'A2' }).every((x) => x.chunk.level === 'A2')).toBe(true);
  });
  it('không lọc gì thì trả đủ 17, sắp gói A trước', () => {
    const all = filterLibrary(items, {});
    expect(all).toHaveLength(17);
    const packs = all.map((x) => x.chunk.pack);
    expect(packs).toEqual([...packs].sort());
  });
  it('đếm theo trạng thái', () => {
    expect(countByStatus(items)).toEqual({ new: 15, learning: 1, known: 1 });
  });
});
