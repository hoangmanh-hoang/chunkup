import { afterEach, describe, expect, it } from 'vitest';
import aa2 from '../../data/library/A-A2.json';
import ab1 from '../../data/library/A-B1.json';
import ba2 from '../../data/library/B-A2.json';
import cb1 from '../../data/library/C-B1.json';
import starter from '../../data/seed/starter-sample.json';
import { chunkMeaning, noteMeaning, translation } from '../../src/core/lang';
import { contentFromLibrary } from '../../src/core/session/prompt';
import type { LibraryChunk } from '../../src/core/types';
import { enStrings } from '../../src/ui/strings.en';
import { setStrings, vi, viText } from '../../src/ui/strings.vi';

// Chữ cái có dấu riêng của tiếng Việt (không gồm ký tự tiếng Anh nào)
const VN = /[ăâđêôơưàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i;

const lib = [starter, aa2, ab1, ba2, cb1].flat() as unknown as LibraryChunk[];

/** Duyệt mọi lá chuỗi (gọi thử hàm với tham số mẫu) */
function leaves(o: unknown, path = ''): [string, string][] {
  if (typeof o === 'string') return [[path, o]];
  if (typeof o === 'function') {
    const args = Array.from({ length: o.length }, () => 1);
    return leaves((o as (...a: unknown[]) => unknown)(...args), path);
  }
  if (o && typeof o === 'object') return Object.entries(o).flatMap(([k, v]) => leaves(v, `${path}.${k}`));
  return [];
}

describe('Chế độ English', () => {
  afterEach(() => setStrings(viText));

  it('bộ chuỗi English không có chữ Việt nào', () => {
    const bad = leaves(enStrings).filter(([p, s]) => VN.test(s) && !p.startsWith('.language.vi'));
    expect(bad).toEqual([]);
  });

  it('bộ chuỗi English đủ khoá như bản tiếng Việt', () => {
    const keys = (o: object) =>
      leaves(o)
        .map(([p]) => p)
        .sort();
    expect(keys(enStrings)).toEqual(keys(viText));
  });

  it('vi là proxy theo bộ chuỗi đang chọn, kể cả khi lấy nhánh con từ trước', () => {
    const home = vi.home;
    setStrings(enStrings);
    expect(vi.appName).toBe(enStrings.appName);
    expect(home).toEqual(enStrings.home);
    setStrings(viText);
    expect(home).toEqual(viText.home);
  });

  it('mọi cụm thư viện có nghĩa tiếng Anh, không lẫn chữ Việt', () => {
    expect(lib.length).toBeGreaterThan(250);
    for (const c of lib) {
      expect(c.meaning_en_chunk, c.id).toBeTruthy();
      expect(c.meaning_en, c.id).toBeTruthy();
      expect(VN.test(`${c.meaning_en} ${c.meaning_en_chunk}`), c.id).toBe(false);
      expect(VN.test(contentFromLibrary(c, 'en').pattern ?? ''), c.id).toBe(false);
      for (const x of c.contrast ?? []) expect(x.meaning_en, `${c.id} › ${x.chunk}`).toBeTruthy();
    }
  });

  it('nội dung học ở chế độ English bỏ hết câu dịch', () => {
    for (const c of lib) {
      const s = contentFromLibrary(c, 'en');
      expect(s.meaningVi).toBe(chunkMeaning(c, 'en'));
      expect(s.examples.every((e) => e.vi === '')).toBe(true);
      expect(s.variations.every((v) => v.vi === '')).toBe(true);
    }
    const c = lib[0] as LibraryChunk;
    expect(contentFromLibrary(c).meaningVi).toBe(c.meaning_vi_chunk);
  });

  it('nghĩa sổ tay và câu dịch theo ngôn ngữ', () => {
    const c = lib[0] as LibraryChunk;
    expect(noteMeaning({ meaningVi: 'nghĩa riêng', meaningEn: '' }, c, 'en')).toBe(c.meaning_en_chunk);
    expect(noteMeaning({ meaningVi: 'nghĩa riêng', meaningEn: 'own' }, c, 'en')).toBe('own');
    expect(noteMeaning({ meaningVi: 'nghĩa riêng' }, c, 'vi')).toBe('nghĩa riêng');
    expect(translation('xin chào', 'en')).toBe('');
    expect(translation('xin chào', 'vi')).toBe('xin chào');
  });
});
