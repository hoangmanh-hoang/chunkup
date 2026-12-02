// Tự chấm điểm (docs/03 mục 3). Không dùng compromise: luật dạng từ dùng chung với
// mini-ngôn ngữ match (src/core/chunks/match.ts) để chấm và khớp cụm luôn nhất quán.
import { forms, IRREGULAR, sentenceMatches, tokenize } from '../chunks/match';
import type { Rating } from '../scheduler';
import type { Facet } from '../types';

// ---------------------------------------------------------------------------
// Chuẩn hoá & dạng từ
// ---------------------------------------------------------------------------

/** Chữ thường, bỏ dấu câu, gộp khoảng trắng, mở rộng viết tắt (don't → do not) */
export const normalize = (text: string): string => tokenize(text).join(' ');

const IRREGULAR_LEMMA = new Map<string, string>();
for (const [lemma, list] of Object.entries(IRREGULAR)) for (const w of list) IRREGULAR_LEMMA.set(w, lemma);

/** Các lemma có thể sinh ra từ này (đoán ngược luật -s/-ed/-ing rồi kiểm lại bằng forms) */
export function lemmasOf(word: string): Set<string> {
  const out = new Set<string>();
  const irregular = IRREGULAR_LEMMA.get(word);
  if (irregular) out.add(irregular);
  const guesses = [word];
  for (const [suffix, add] of [
    ['ies', 'y'],
    ['ied', 'y'],
    ['es', ''],
    ['s', ''],
    ['ed', ''],
    ['ed', 'e'],
    ['d', ''],
    ['ing', ''],
    ['ing', 'e'],
  ] as const) {
    if (word.endsWith(suffix) && word.length > suffix.length + 1) guesses.push(word.slice(0, -suffix.length) + add);
  }
  // stopped → stop, running → run (phụ âm cuối bị gấp đôi)
  const doubled = /^(.*?)([b-df-hj-np-tv-z])\2(ed|ing)$/.exec(word);
  if (doubled) guesses.push(`${doubled[1]}${doubled[2]}`);
  for (const g of guesses) if (forms(g).has(word)) out.add(g);
  return out;
}

export const sameLemma = (a: string, b: string): boolean => {
  if (a === b) return true;
  const la = lemmasOf(a);
  for (const l of lemmasOf(b)) if (la.has(l)) return true;
  return false;
};

export function levenshtein(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        (prev[j] ?? 0) + 1,
        (cur[j - 1] ?? 0) + 1,
        (prev[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[b.length] ?? 0;
}

/** Lỗi gõ nhỏ được chấp nhận: ≤ 1 ký tự với từ ≤ 6 ký tự, ≤ 2 với từ dài hơn */
export const isSmallTypo = (typed: string, expected: string): boolean =>
  levenshtein(typed, expected) <= (expected.length <= 6 ? 1 : 2);

// ---------------------------------------------------------------------------
// Chấm đáp án
// ---------------------------------------------------------------------------

/**
 * exact: đúng y hệt · form: đúng từ nhưng sai dạng (allow ↔ allowed) · typo: gõ nhầm nhẹ
 * wrong: sai · uncertain: máy không chắc (chỉ produce) → để người học tự chọn điểm
 */
export type Verdict = 'exact' | 'form' | 'typo' | 'wrong' | 'uncertain';

/** Thẻ cloze: so cụm gõ vào với phần bị khuyết, từng từ một */
export function gradeCloze(answer: string, expected: string): Verdict {
  const got = tokenize(answer);
  const want = tokenize(expected);
  if (got.length === 0 || got.length !== want.length) return 'wrong';
  let verdict: Verdict = 'exact';
  for (const [i, w] of want.entries()) {
    const g = got[i] ?? '';
    if (g === w) continue;
    if (sameLemma(g, w)) verdict = verdict === 'typo' ? 'typo' : 'form';
    else if (isSmallTypo(g, w)) verdict = 'typo';
    else return 'wrong';
  }
  return verdict;
}

/** F1 theo từ giữa hai câu (đếm cả từ lặp) */
export function tokenF1(a: string, b: string): number {
  const ta = tokenize(a);
  const tb = tokenize(b);
  if (ta.length === 0 || tb.length === 0) return 0;
  const bag = new Map<string, number>();
  for (const t of tb) bag.set(t, (bag.get(t) ?? 0) + 1);
  let common = 0;
  for (const t of ta) {
    const n = bag.get(t) ?? 0;
    if (n > 0) {
      common++;
      bag.set(t, n - 1);
    }
  }
  if (common === 0) return 0;
  const p = common / ta.length;
  const r = common / tb.length;
  return (2 * p * r) / (p + r);
}

export const PRODUCE_F1 = 0.6;

/**
 * Thẻ produce: đạt khi câu chứa đúng khung cụm (mẫu match) VÀ giống một câu mẫu (F1 ≥ 0.6).
 * Có khung mà không giống câu mẫu thì có thể vẫn đúng theo cách khác → 'uncertain', không đánh trượt.
 */
export function gradeProduce(answer: string, patterns: readonly string[], models: readonly string[]): Verdict {
  if (tokenize(answer).length === 0) return 'wrong';
  const hasFrame = sentenceMatches(answer, patterns);
  const best = Math.max(0, ...models.map((m) => tokenF1(answer, m)));
  if (hasFrame && best >= PRODUCE_F1) return best === 1 ? 'exact' : 'form';
  return hasFrame || best >= PRODUCE_F1 ? 'uncertain' : 'wrong';
}

// ---------------------------------------------------------------------------
// Đổi kết quả thành điểm FSRS
// ---------------------------------------------------------------------------

/** Giây/lượt ước lượng ban đầu (docs/03 mục 2.4), dùng tới khi có đủ dữ liệu thật */
export const DEFAULT_MEDIAN_MS: Record<Facet, number> = { recognize: 6000, cloze: 10000, produce: 21500 };
/** Cần ít nhất chừng này câu đúng mới dùng trung vị thật (tránh trung vị nhảy loạn lúc đầu) */
export const MIN_SAMPLES = 10;
/** Báo cáo nghiên cứu 2026-12-02 (đề xuất #3): trung vị trên 100–200 lượt cho ổn định */
export const MEDIAN_WINDOW = 100;
/** Lượt lâu hơn mức này coi như bị gián đoạn: không dùng để chấm, không đưa vào trung vị */
export const MAX_VALID_MS = 90_000;
/** Chậm hơn 2,5× thời gian kỳ vọng → Hard (trước đây 2×, dễ chấm Hard oan) */
export const HARD_FACTOR = 2.5;
/** Nhanh hơn 0,5× thời gian kỳ vọng → Easy, chỉ khi thẻ đủ điều kiện (xem ratingFor) */
export const EASY_FACTOR = 0.5;
/** Easy theo tốc độ chỉ cho thẻ nhận diện đã khá bền */
export const EASY_MIN_STABILITY = 7;
/** Số từ của một câu "chuẩn" dùng để chuẩn hoá thời gian theo độ dài */
const REF_WORDS = 10;

/**
 * Câu dài thì đọc/gõ lâu hơn: thời gian kỳ vọng = trung vị × hệ số độ dài.
 * Giới hạn 0,6–1,8 để câu cực ngắn/dài không làm ngưỡng lệch quá xa.
 */
export function lengthFactor(text: string): number {
  const words = tokenize(text).length || REF_WORDS;
  return Math.min(1.8, Math.max(0.6, words / REF_WORDS));
}

/** Trung vị thời gian của tối đa 100 câu ĐÚNG gần nhất (cũ → mới); ít dữ liệu thì dùng ước lượng */
export function medianMs(facet: Facet, recentCorrectMs: readonly number[]): number {
  const xs = recentCorrectMs.filter((x) => Number.isFinite(x) && x > 0 && x <= MAX_VALID_MS).slice(-MEDIAN_WINDOW);
  if (xs.length < MIN_SAMPLES) return DEFAULT_MEDIAN_MS[facet];
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? (s[mid] ?? 0) : ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2;
}

export interface RatingInput {
  verdict: Exclude<Verdict, 'uncertain'>;
  facet: Facet;
  /** Số lần xem gợi ý */
  hints: number;
  durationMs: number;
  medianMs: number;
  /** Hệ số độ dài câu (lengthFactor); mặc định 1 */
  lengthFactor?: number;
  /** false khi người học rời tab giữa chừng: thời gian không đáng tin */
  timeValid?: boolean;
  /** Trạng thái thẻ TRƯỚC lượt này */
  stability: number;
  state: 0 | 1 | 2 | 3;
}

/**
 * Bảng docs/03 mục 3, đã chỉnh theo báo cáo nghiên cứu 2026-12-02 (đề xuất #2, #3):
 * thời gian trả lời là tín hiệu nhiễu (chỉ 39,8% người dùng Anki có thứ tự thời gian khớp điểm),
 * nên chỉ dùng thận trọng.
 */
export function ratingFor(i: RatingInput): Rating {
  if (i.verdict === 'wrong') return 1;
  if (i.hints > 0 || i.verdict === 'typo' || i.verdict === 'form') return 2;
  const timeOk = (i.timeValid ?? true) && i.durationMs <= MAX_VALID_MS;
  if (!timeOk) return 3;
  const expected = i.medianMs * (i.lengthFactor ?? 1);
  if (i.durationMs > HARD_FACTOR * expected) return 2;
  // Easy theo tốc độ: chỉ thẻ nhận diện, đang ở trạng thái ôn (không vừa quên), S ≥ 7 ngày.
  // Không bao giờ cho cloze/produce: gõ nhanh không có nghĩa là nhớ chắc hơn.
  const easyAllowed = i.facet === 'recognize' && i.state === 2 && i.stability >= EASY_MIN_STABILITY;
  if (easyAllowed && i.durationMs < EASY_FACTOR * expected) return 4;
  return 3;
}
