// Chọn nội dung theo ngôn ngữ học (thuần, không dùng API trình duyệt).
// 'en' = chế độ English: không hiện chữ Việt nào — nghĩa lấy định nghĩa tiếng Anh tự viết, câu dịch bị bỏ.
import type { LibraryChunk, Note } from './types';

export type Lang = 'vi' | 'en';

/** Nghĩa của cụm thư viện; thiếu định nghĩa tiếng Anh thì trả rỗng (không lộ tiếng Việt) */
export const chunkMeaning = (c: Pick<LibraryChunk, 'meaning_vi_chunk' | 'meaning_en_chunk'>, lang: Lang): string =>
  lang === 'en' ? (c.meaning_en_chunk ?? '') : c.meaning_vi_chunk;

/** Khung câu: bản tiếng Anh nếu khung gốc có ghi chú tiếng Việt */
export const chunkPattern = (c: Pick<LibraryChunk, 'pattern' | 'pattern_en'>, lang: Lang): string | undefined =>
  lang === 'en' ? (c.pattern_en ?? c.pattern) : c.pattern;

/** Nghĩa của từ chính */
export const wordMeaning = (c: Pick<LibraryChunk, 'meaning_vi' | 'meaning_en'>, lang: Lang): string =>
  lang === 'en' ? (c.meaning_en ?? '') : c.meaning_vi;

/** Nghĩa của mục sổ tay: của riêng mục trước, rồi tới cụm thư viện gốc */
export function noteMeaning(
  note: Pick<Note, 'meaningVi' | 'meaningEn'>,
  lib: LibraryChunk | undefined,
  lang: Lang,
): string {
  if (lang === 'en') return note.meaningEn || (lib ? chunkMeaning(lib, 'en') : '');
  return note.meaningVi || (lib ? lib.meaning_vi_chunk : '');
}

/** Bản dịch tiếng Việt của câu: ẩn ở chế độ English */
export const translation = (vi: string | undefined, lang: Lang): string => (lang === 'en' ? '' : (vi ?? ''));
