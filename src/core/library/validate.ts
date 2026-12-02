// Kiểm tra chất lượng một cụm thư viện — bản TS của các luật trong tools/validate_library.py
// (schema + mỗi câu ví dụ chứa cụm + độ dài câu + câu chia cụm khớp + ≥ 2 nhãn biến đổi).
// Dùng ở màn Duyệt dữ liệu để chặn bản sửa hỏng trước khi đưa vào thư viện.
import { parsePattern, sentenceMatches, tokenize } from '../chunks/match';
import { libraryChunkSchema } from '../schemas';
import type { LibraryChunk } from '../types';

export const MIN_WORDS = 5;
export const MAX_WORDS = 20;

export type ChunkCheck = { ok: true; chunk: LibraryChunk } | { ok: false; errors: string[] };

export function checkChunk(raw: unknown): ChunkCheck {
  const parsed = libraryChunkSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((i) => `schema · ${i.path.join('/') || '(gốc)'}: ${i.message}`),
    };
  }
  const c = parsed.data;
  const errors: string[] = [];
  for (const p of c.match) {
    try {
      parsePattern(p);
    } catch (e) {
      errors.push(String(e instanceof Error ? e.message : e));
    }
  }
  if (errors.length) return { ok: false, errors };
  for (const [i, ex] of c.examples.entries()) {
    const n = i + 1;
    if (!sentenceMatches(ex.en, c.match))
      errors.push(`ví dụ ${n} không khớp mẫu match ${JSON.stringify(c.match)}: "${ex.en}"`);
    const words = tokenize(ex.en).length;
    if (words < MIN_WORDS || words > MAX_WORDS)
      errors.push(`ví dụ ${n} dài ${words} từ (cho phép ${MIN_WORDS}–${MAX_WORDS})`);
    if (ex.chunked !== undefined && ex.chunked.replaceAll(' | ', ' ').trim() !== ex.en.trim()) {
      errors.push(`ví dụ ${n}: 'chunked' bỏ ' | ' không ra đúng câu en`);
    }
  }
  if (new Set(c.variations.map((v) => v.label)).size < 2) errors.push('variations cần ít nhất 2 nhãn khác nhau');
  return errors.length ? { ok: false, errors } : { ok: true, chunk: c };
}

/** Câu chia cụm "A | B | C" → câu thường; dùng khi người duyệt sửa câu ở dạng có dấu | */
export const unchunk = (chunked: string): string => chunked.replaceAll(' | ', ' ').replace(/\s+/g, ' ').trim();
