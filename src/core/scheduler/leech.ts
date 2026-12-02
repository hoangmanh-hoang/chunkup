// Cụm "cứng đầu" và cụm hay nhầm (docs/03 mục 5). Hàm thuần.
import { sentenceMatches } from '../chunks/match';
import type { FsrsCard } from '../types';

/** Quên ≥ 4 lần ở một kỹ năng → cứng đầu; quên thêm 4 lần nữa (≥ 8) → gợi ý tạm hoãn */
export const LEECH_LAPSES = 4;
export const CONFUSION_MIN = 2;

export type LeechStage = 'ok' | 'leech' | 'suggest-suspend';

/**
 * Dựa thẳng vào số lần quên của thẻ, nên không cần lưu thêm trạng thái.
 * Chỉ báo đúng lúc VỪA chạm mốc (lapses = 4 hoặc 8) để liệu trình chữa không bật lại mỗi lần ôn.
 */
export function leechStage(card: Pick<FsrsCard, 'lapses'>): LeechStage {
  if (card.lapses >= 2 * LEECH_LAPSES) return 'suggest-suspend';
  if (card.lapses >= LEECH_LAPSES) return 'leech';
  return 'ok';
}

/** true khi lượt ôn vừa rồi làm thẻ chạm đúng một mốc (4 → mở liệu trình chữa, 8 → gợi ý tạm hoãn) */
export const crossedLeechMark = (
  before: Pick<FsrsCard, 'lapses'>,
  after: Pick<FsrsCard, 'lapses'>,
): LeechStage | null => (leechStage(before) !== leechStage(after) ? leechStage(after) : null);

/** 4 bước của liệu trình chữa (giao diện làm ở GĐ 4) */
export const CURE_STEPS = ['review-all-layers', 'write-two-sentences', 'shadow-three-times', 'relearn'] as const;

export interface ChunkKey {
  /** noteId hoặc libraryId */
  key: string;
  patterns: readonly string[];
}

/**
 * Câu trả lời sai có phải là cụm KHÁC trong số cụm đang học không? (trả lời B cho câu hỏi của A)
 * Đúng cụm của chính mình thì không tính là nhầm.
 */
export function detectConfusion(answer: string, own: ChunkKey, others: readonly ChunkKey[]): string | null {
  if (sentenceMatches(answer, own.patterns)) return null;
  return others.find((o) => o.key !== own.key && sentenceMatches(answer, o.patterns))?.key ?? null;
}

const pairKey = (a: string, b: string) => (a < b ? `${a}\u0000${b}` : `${b}\u0000${a}`);

/** Gom các lần nhầm (A hỏi, B trả lời) thành cặp không thứ tự; ≥ 2 lần thì cần bài đối chiếu */
export function confusedPairs(events: readonly (readonly [string, string])[], min = CONFUSION_MIN): [string, string][] {
  const count = new Map<string, number>();
  for (const [a, b] of events) {
    if (a === b) continue;
    const k = pairKey(a, b);
    count.set(k, (count.get(k) ?? 0) + 1);
  }
  return [...count]
    .filter(([, n]) => n >= min)
    .map(([k]) => k.split('\u0000') as [string, string])
    .sort((x, y) => x[0].localeCompare(y[0]) || x[1].localeCompare(y[1]));
}

export interface ContrastSource {
  key: string;
  chunk: string;
  examples: readonly { en: string }[];
}

export interface ContrastDrillItem {
  /** Câu với chỗ trống thay cho cụm */
  sentence: string;
  answer: string;
  options: [string, string];
}

/** Bài đối chiếu: mỗi cụm một câu, người học chọn cụm đúng cho từng câu. `pick` chọn chỉ số câu ví dụ. */
export function contrastDrill(a: ContrastSource, b: ContrastSource, pick = 0): ContrastDrillItem[] {
  const options: [string, string] = [a.chunk, b.chunk];
  return [a, b].flatMap((src) => {
    const ex = src.examples[pick % Math.max(1, src.examples.length)];
    return ex ? [{ sentence: ex.en, answer: src.chunk, options }] : [];
  });
}

// ---------------------------------------------------------------------------
// Chẩn đoán cụm cứng đầu (báo cáo nghiên cứu 2026-12-02, đề xuất #6):
// tìm nguyên nhân rồi chữa MỘT việc, ≤ 3 phút — thay cho liệu trình nặng làm mọi thứ một lúc.
// Không bắt viết câu riêng khi người học chưa nhớ được hình thức cụm (Barcroft 2004).
// ---------------------------------------------------------------------------

export type LeechCause =
  /** Hay nhầm sang một cụm khác đang học */
  | 'confusion'
  /** Quên nghĩa: sai chủ yếu ở thẻ nhận diện */
  | 'meaning'
  /** Nhớ hình thức rồi nhưng không dùng được trong câu: sai chủ yếu ở thẻ tự viết */
  | 'usage'
  /** Quên mặt chữ / cách viết cụm */
  | 'form';

export interface LeechLog {
  facet: 'recognize' | 'cloze' | 'produce';
  rating: 1 | 2 | 3 | 4;
  answer?: string;
}

export interface LeechDiagnosis {
  cause: LeechCause;
  /** Cụm hay bị nhầm sang (khi cause = 'confusion') */
  confusedWith?: string;
}

/**
 * Thứ tự xét: nhầm cụm (≥ 2 lần) → quên nghĩa (≥ 1/2 số lần quên ở nhận diện)
 * → không dùng được (≥ 1/2 ở tự viết và thẻ điền cụm đã bền, S ≥ 10) → còn lại là quên mặt chữ.
 */
export function diagnoseLeech(
  logs: readonly LeechLog[],
  own: ChunkKey,
  others: readonly ChunkKey[],
  clozeStability: number,
): LeechDiagnosis {
  const lapses = logs.filter((l) => l.rating === 1);
  const hits = new Map<string, number>();
  for (const l of lapses) {
    if (l.facet === 'recognize' || !l.answer) continue;
    const other = detectConfusion(l.answer, own, others);
    if (other) hits.set(other, (hits.get(other) ?? 0) + 1);
  }
  const top = [...hits].sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= CONFUSION_MIN) return { cause: 'confusion', confusedWith: top[0] };
  const half = lapses.length / 2;
  if (lapses.length > 0 && lapses.filter((l) => l.facet === 'recognize').length >= half) return { cause: 'meaning' };
  if (lapses.length > 0 && lapses.filter((l) => l.facet === 'produce').length >= half && clozeStability >= 10) {
    return { cause: 'usage' };
  }
  return { cause: 'form' };
}
