// Lọc danh sách sổ tay (docs/08 GĐ 7). Hàm thuần.
import { foldVi } from '../library/filter';
import type { Level, Note } from '../types';

/** Nguồn của một mục: cụm thư viện, tự thêm trong app, hay lưu từ trang web (extension) */
export type NoteSourceKind = 'library' | 'manual' | 'web';

export interface NotebookItem {
  note: Note;
  level?: Level;
  topics: string[];
  source: NoteSourceKind;
  /** Hạn ôn sớm nhất trong các thẻ còn sống (ISO) */
  dueAt?: string;
  /** Nghĩa tiếng Anh của cụm thư viện gốc (chế độ English, khi mục chưa có nghĩa riêng) */
  libMeaningEn?: string;
}

export interface NotebookQuery {
  q?: string;
  level?: Level;
  topic?: string;
  source?: NoteSourceKind;
  tag?: string;
}

export const sourceKind = (n: Note): NoteSourceKind =>
  n.source?.url ? 'web' : n.origin === 'library' ? 'library' : 'manual';

/** Tìm theo cụm, nghĩa (không dấu cũng được), câu ví dụ, nhãn; mới thêm lên trước */
export function filterNotebook(items: readonly NotebookItem[], q: NotebookQuery): NotebookItem[] {
  const needle = foldVi(q.q?.trim() ?? '');
  return items
    .filter(
      (it) =>
        (!q.level || it.level === q.level) &&
        (!q.topic || it.topics.includes(q.topic)) &&
        (!q.source || it.source === q.source) &&
        (!q.tag || it.note.tags.includes(q.tag)) &&
        (!needle ||
          foldVi(
            [it.note.chunk, it.note.meaningVi, ...it.note.examples.map((e) => e.en), ...it.note.tags].join(' '),
          ).includes(needle)),
    )
    .sort((a, b) => b.note.createdAt.localeCompare(a.note.createdAt));
}

/** Chuẩn hoá nhãn người dùng gõ: chữ thường, gạch nối thay khoảng trắng, bỏ trùng */
export function normalizeTags(raw: string): string[] {
  return [
    ...new Set(
      raw
        .split(/[,#]/)
        .map((t) => t.trim().toLowerCase().replace(/\s+/g, '-'))
        .filter(Boolean),
    ),
  ];
}
