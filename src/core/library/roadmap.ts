// Lộ trình cụm mới (docs/04 mục 6). Hàm thuần.
import type { LibraryChunk, Topic } from '../types';

/** Gói A trước (xương sống), rồi cấp thấp → cao, trong cùng cấp theo thứ hạng tần suất NGSL */
export const libraryOrder = (a: LibraryChunk, b: LibraryChunk): number =>
  a.pack.localeCompare(b.pack) ||
  a.level.localeCompare(b.level) ||
  (a.freq_rank ?? 1e9) - (b.freq_rank ?? 1e9) ||
  a.id.localeCompare(b.id);

/**
 * Thứ tự giới thiệu cụm mới: cụm thuộc chủ đề người học chọn đi trước (giữ thứ tự gốc trong mỗi nhóm).
 * Không có chủ đề ưu tiên thì chỉ theo libraryOrder.
 */
export function orderNewChunks(chunks: readonly LibraryChunk[], preferred: readonly Topic[]): LibraryChunk[] {
  const base = [...chunks].sort(libraryOrder);
  if (preferred.length === 0) return base;
  const hit = (c: LibraryChunk) => c.topics.some((t) => preferred.includes(t));
  return [...base.filter(hit), ...base.filter((c) => !hit(c))];
}

/**
 * Cặp cụm dễ nhầm lấy từ trường `contrast`: A ghi B là cụm dễ nhầm (trùng tên cụm, không phân biệt hoa/thường)
 * → không giới thiệu A và B trong cùng một ngày (docs/04 mục 6, docs/03 mục 5).
 */
export function contrastPairs(chunks: readonly LibraryChunk[]): [string, string][] {
  const byName = new Map(chunks.map((c) => [c.chunk.trim().toLowerCase(), c.id]));
  const pairs = new Set<string>();
  for (const c of chunks) {
    for (const x of c.contrast ?? []) {
      const other = byName.get(x.chunk.trim().toLowerCase());
      if (other && other !== c.id) pairs.add([c.id, other].sort().join('\u0000'));
    }
  }
  return [...pairs].map((p) => p.split('\u0000') as [string, string]);
}
