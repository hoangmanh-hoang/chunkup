// Xây phiên học mỗi ngày + bộ điều tiết tải (docs/03 mục 6–7). Hàm thuần: mọi dữ liệu truyền vào.
import type { Facet, FsrsCard } from '../types';

// ---------------------------------------------------------------------------
// Ngày học (bắt đầu lúc 4:00 sáng theo giờ máy)
// ---------------------------------------------------------------------------

export interface StudyDay {
  /** Khoá ngày dạng "2026-12-02" (ngày lịch của buổi sáng mở đầu ngày học) */
  key: string;
  start: Date;
  /** Hết ngày học (không gồm) = 4:00 sáng hôm sau */
  end: Date;
}

export function studyDay(now: Date, dayStartsAtHour: number): StudyDay {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), dayStartsAtHour);
  // 0:00–3:59 vẫn tính là ngày hôm trước
  if (now < start) start.setDate(start.getDate() - 1);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1, dayStartsAtHour);
  const p = (n: number) => String(n).padStart(2, '0');
  return { key: `${start.getFullYear()}-${p(start.getMonth() + 1)}-${p(start.getDate())}`, start, end };
}

// ---------------------------------------------------------------------------
// Bộ điều tiết (docs/03 mục 7)
// ---------------------------------------------------------------------------

/**
 * Hệ số dự phòng cho thẻ sai quay lại trong phiên, giống tools/mo-phong-tai.mjs
 * (nơi đã ra kết quả mô phỏng ở docs/03 mục 7).
 */
export const FORECAST_OVERHEAD = 1.3;
export const RESCUE_FACTOR = 1.5;

/** F ≤ 0.7B → newCap · F ≥ B → 0 · ở giữa giảm tuyến tính */
export function newCountFor(forecastMin: number, budgetMin: number, newCap: number): number {
  if (budgetMin <= 0) return 0;
  const factor = Math.min(1, Math.max(0, (budgetMin - forecastMin) / (0.3 * budgetMin)));
  return Math.round(newCap * factor);
}

// ---------------------------------------------------------------------------
// Hàng đợi
// ---------------------------------------------------------------------------

export interface QueueCard {
  cardId: string;
  noteId: string;
  facet: Facet;
  mem: FsrsCard;
  /** Chủ đề / thẻ gắn của note, dùng để trộn xen kẽ */
  topics: readonly string[];
  /** Note từ sổ tay hay thư viện */
  origin: 'library' | 'notebook';
}

export interface NewCandidate {
  libraryId: string;
  topics: readonly string[];
}

export type QueueItem =
  | { kind: 'review'; cardId: string; noteId: string; facet: Facet; topics: readonly string[]; r: number }
  | { kind: 'new-note'; cardId: string; noteId: string; facet: Facet; topics: readonly string[] }
  | { kind: 'new-library'; libraryId: string; facet: 'recognize'; topics: readonly string[] };

export interface QueueInput {
  now: Date;
  settings: { dailyBudgetMin: number; newCap: number; dayStartsAtHour: number };
  /** Thẻ còn sống, chưa nghỉ */
  cards: readonly QueueCard[];
  /** R hiện tại của một thẻ (SchedulerPort.retrievability) */
  retrievability: (facet: Facet, mem: FsrsCard, now: Date) => number;
  /** Thời gian/lượt theo kỹ năng (ms) — trung vị thật hoặc ước lượng */
  msPerReview: Record<Facet, number>;
  /** Cụm thư viện chưa học, đã xếp theo lộ trình (docs/04 mục 6) */
  libraryCandidates: readonly NewCandidate[];
  /** Note đã ôn một kỹ năng hôm nay (luật anh em tính cả lượt đã làm) */
  reviewedTodayNoteIds?: ReadonlySet<string>;
  /** Số cụm mới đã học hôm nay (học tiếp trong ngày thì không cho thêm quá hạn mức) */
  newIntroducedToday?: number;
  /** Cặp hay nhầm: khoá là noteId hoặc libraryId */
  confusedPairs?: readonly (readonly [string, string])[];
}

export interface DailyQueue {
  day: StudyDay;
  items: QueueItem[];
  /** Thẻ đến hạn bị dời sang ngày sau vì quá tải (chế độ giải cứu) */
  deferredCardIds: string[];
  forecastMin: number;
  newToday: number;
}

const isLearning = (c: QueueCard) => c.mem.state === 1 || c.mem.state === 3;

export function buildDailyQueue(input: QueueInput): DailyQueue {
  const { now, settings, msPerReview } = input;
  const day = studyDay(now, settings.dayStartsAtHour);
  const doneToday = input.reviewedTodayNoteIds ?? new Set<string>();
  const minutes = (f: Facet) => (msPerReview[f] / 60_000) * FORECAST_OVERHEAD;

  // 1) Đến hạn trước khi hết ngày học. "Cụm mới" là note CHƯA HỌC lần nào (xử lý ở bước 6);
  //    thẻ kỹ năng vừa mở khoá của note đã học thì tính là thẻ ôn, không chiếm chỗ cụm mới.
  const studied = new Set(input.cards.filter((c) => c.mem.reps > 0).map((c) => c.noteId));
  const due = input.cards.filter((c) => studied.has(c.noteId) && c.mem.dueAt < day.end);

  // 2) Luật anh em: mỗi note 1 thẻ (R thấp nhất). Note đã ôn hôm nay thì chỉ giữ thẻ đang ở bước học trong ngày.
  const best = new Map<string, { card: QueueCard; r: number }>();
  for (const card of due) {
    if (doneToday.has(card.noteId) && !isLearning(card)) continue;
    const r = input.retrievability(card.facet, card.mem, now);
    const cur = best.get(card.noteId);
    if (!cur || r < cur.r) best.set(card.noteId, { card, r });
  }

  // 3) Sắp quên nhất lên trước
  const ranked = [...best.values()].sort((a, b) => a.r - b.r || a.card.cardId.localeCompare(b.card.cardId));

  // 4) Quá 1,5 × ngân sách thì cắt; phần dư dời sang ngày sau
  const forecastMin = ranked.reduce((sum, x) => sum + minutes(x.card.facet), 0);
  const reviews: QueueItem[] = [];
  const deferredCardIds: string[] = [];
  let used = 0;
  for (const { card, r } of ranked) {
    const m = minutes(card.facet);
    if (used + m > RESCUE_FACTOR * settings.dailyBudgetMin) {
      deferredCardIds.push(card.cardId);
      continue;
    }
    used += m;
    reviews.push({
      kind: 'review',
      cardId: card.cardId,
      noteId: card.noteId,
      facet: card.facet,
      topics: card.topics,
      r,
    });
  }

  // 5) Bộ điều tiết
  const newToday = Math.max(
    0,
    newCountFor(forecastMin, settings.dailyBudgetMin, settings.newCap) - (input.newIntroducedToday ?? 0),
  );

  // 6) Cụm mới: sổ tay trước (theo thứ tự tạo), rồi thư viện; tránh 2 cụm hay nhầm cùng ngày
  const pairs = input.confusedPairs ?? [];
  const chosenKeys = new Set<string>();
  const clashes = (key: string) =>
    pairs.some(([a, b]) => (a === key && chosenKeys.has(b)) || (b === key && chosenKeys.has(a)));
  const fresh: QueueItem[] = [];
  const notebookNew = input.cards
    .filter((c) => !studied.has(c.noteId) && !doneToday.has(c.noteId))
    .sort((a, b) => (a.origin === b.origin ? 0 : a.origin === 'notebook' ? -1 : 1));
  for (const c of notebookNew) {
    if (fresh.length >= newToday) break;
    if (clashes(c.noteId)) continue;
    chosenKeys.add(c.noteId);
    fresh.push({ kind: 'new-note', cardId: c.cardId, noteId: c.noteId, facet: c.facet, topics: c.topics });
  }
  for (const c of input.libraryCandidates) {
    if (fresh.length >= newToday) break;
    if (clashes(c.libraryId)) continue;
    chosenKeys.add(c.libraryId);
    fresh.push({ kind: 'new-library', libraryId: c.libraryId, facet: 'recognize', topics: c.topics });
  }

  // 7) Trộn xen kẽ: thẻ ôn đi trước cụm mới (ôn mới là "giữ" được trí nhớ), rồi tránh liền nhau cùng kỹ năng/chủ đề
  return { day, items: interleave([...reviews, ...fresh]), deferredCardIds, forecastMin, newToday };
}

const sameTopic = (a: readonly string[], b: readonly string[]) => a.some((t) => b.includes(t));

/**
 * Giữ gần đúng thứ tự ưu tiên, nhưng ưu tiên phần tử kế tiếp khác kỹ năng VÀ khác chủ đề với phần tử vừa xếp.
 * Chỉ nhìn trước tối đa `window` phần tử để thẻ sắp quên không bị đẩy xuống quá xa.
 */
export function interleave<T extends { facet: Facet; topics: readonly string[] }>(
  items: readonly T[],
  window = 4,
): T[] {
  const rest = [...items];
  const out: T[] = [];
  while (rest.length > 0) {
    const last = out.at(-1);
    let pick = 0;
    if (last) {
      const ok = (x: T) => x.facet !== last.facet && !sameTopic(x.topics, last.topics);
      const okFacet = (x: T) => x.facet !== last.facet;
      const head = rest.slice(0, window);
      const i = head.findIndex(ok);
      const j = head.findIndex((x) => okFacet(x) || !sameTopic(x.topics, last.topics));
      pick = i >= 0 ? i : Math.max(j, 0);
    }
    out.push(...rest.splice(pick, 1));
  }
  return out;
}

/** Thẻ sai trong phiên: chèn lại sau `gap` thẻ (nơi gọi chọn gap ngẫu nhiên 3–5) */
export function requeueAfterFail<T>(queue: readonly T[], index: number, gap: number): T[] {
  const item = queue[index];
  if (item === undefined) return [...queue];
  const out = [...queue];
  out.splice(Math.min(out.length, index + 1 + gap), 0, item);
  return out;
}
