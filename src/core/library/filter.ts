// Lọc & tìm kiếm thư viện cụm (màn Thư viện, docs/08 GĐ 5). Hàm thuần.
import type { Level as SkillLevel } from '../scheduler/ladder';
import type { Level, LibraryChunk, Pack, Topic } from '../types';

/** Trạng thái của một cụm thư viện với người học */
export type LibraryStatus = 'new' | 'learning' | 'known';

export interface LibraryItem {
  chunk: LibraryChunk;
  status: LibraryStatus;
  /** Cấp trong vườn trí nhớ (null nếu chưa học hoặc đã đánh dấu biết) */
  level: SkillLevel | null;
}

export interface LibraryQuery {
  pack?: Pack;
  level?: Level;
  topic?: Topic;
  status?: LibraryStatus;
  /** Từ khoá: khớp cụm, từ chính, khung câu, nghĩa tiếng Việt, câu ví dụ */
  text?: string;
}

/** Bỏ dấu tiếng Việt + chữ thường: gõ "cho phep" vẫn tìm ra "cho phép" */
export function foldVi(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const haystack = (c: LibraryChunk) =>
  foldVi(
    [
      c.chunk,
      c.headword,
      c.pattern,
      c.meaning_vi,
      c.meaning_vi_chunk,
      ...c.examples.map((e) => e.en),
      ...c.examples.map((e) => e.vi),
    ].join(' | '),
  );

/** Thứ tự hiển thị: gói A → C, cấp thấp → cao, thứ hạng tần suất, rồi tên cụm */
const order = (a: LibraryChunk, b: LibraryChunk) =>
  a.pack.localeCompare(b.pack) ||
  a.level.localeCompare(b.level) ||
  (a.freq_rank ?? 1e9) - (b.freq_rank ?? 1e9) ||
  a.chunk.localeCompare(b.chunk);

export function filterLibrary(items: readonly LibraryItem[], q: LibraryQuery): LibraryItem[] {
  // Mọi từ trong ô tìm kiếm đều phải xuất hiện (không cần đúng thứ tự)
  const words = q.text ? foldVi(q.text).split(' ').filter(Boolean) : [];
  return items
    .filter(
      (it) =>
        (!q.pack || it.chunk.pack === q.pack) &&
        (!q.level || it.chunk.level === q.level) &&
        (!q.topic || it.chunk.topics.includes(q.topic)) &&
        (!q.status || it.status === q.status) &&
        (words.length === 0 || words.every((w) => haystack(it.chunk).includes(w))),
    )
    .sort((a, b) => order(a.chunk, b.chunk));
}

/** Đếm theo trạng thái để hiện trên đầu màn */
export function countByStatus(items: readonly LibraryItem[]): Record<LibraryStatus, number> {
  const out: Record<LibraryStatus, number> = { new: 0, learning: 0, known: 0 };
  for (const it of items) out[it.status]++;
  return out;
}
