// Động lực & thống kê (docs/07 mục 3.5, 5; docs/03 mục 8). Hàm thuần: mọi thời điểm truyền vào.
import { studyDay } from '../queue';
import { XP_PER_REVIEW } from '../session/summary';
import type { Facet } from '../types';

const DAY = 86_400_000;

/** "2026-12-02" → ngày đó + n ngày (lịch, không lệch giờ mùa hè vì tính theo ngày/tháng/năm) */
export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

export const dayKeyOf = (at: string | Date, dayStartsAtHour: number) =>
  studyDay(typeof at === 'string' ? new Date(at) : at, dayStartsAtHour).key;

/** Số lượt ôn theo ngày học (ngày bắt đầu lúc 4:00) */
export function dailyCounts(logs: readonly { reviewedAt: string }[], dayStartsAtHour: number): Map<string, number> {
  const out = new Map<string, number>();
  for (const l of logs) {
    const k = dayKeyOf(l.reviewedAt, dayStartsAtHour);
    out.set(k, (out.get(k) ?? 0) + 1);
  }
  return out;
}

export const FREEZES_PER_MONTH = 2;

export interface Streak {
  /** Số ngày có học trong chuỗi hiện tại */
  days: number;
  studiedToday: boolean;
  /** Ngày nghỉ phép đã dùng trong tháng này (cho chuỗi hiện tại) */
  freezesUsed: number;
  freezesLeft: number;
}

/**
 * Chuỗi ngày có 2 "ngày nghỉ phép" mỗi tháng (docs/07 mục 5): ngày bỏ học được tự lấp bằng phép
 * của tháng chứa ngày đó; hết phép thì chuỗi dừng. Hôm nay chưa học không làm vỡ chuỗi.
 */
export function streakOf(studied: ReadonlySet<string>, todayKey: string, perMonth = FREEZES_PER_MONTH): Streak {
  const studiedToday = studied.has(todayKey);
  const used = new Map<string, number>();
  let days = 0;
  let cursor = studiedToday ? todayKey : addDays(todayKey, -1);
  // Ngày nghỉ phép chỉ có ý nghĩa nếu trước nó còn ngày học: dò tới khi gặp khoảng trống không lấp được
  const pendingFreezes: string[] = [];
  for (let guard = 0; guard < 3660; guard++) {
    if (studied.has(cursor)) {
      days++;
      for (const f of pendingFreezes.splice(0)) used.set(f.slice(0, 7), (used.get(f.slice(0, 7)) ?? 0) + 1);
    } else {
      const month = cursor.slice(0, 7);
      const usedHere = (used.get(month) ?? 0) + pendingFreezes.filter((f) => f.startsWith(month)).length;
      if (usedHere >= perMonth) break;
      pendingFreezes.push(cursor);
    }
    cursor = addDays(cursor, -1);
  }
  const thisMonth = todayKey.slice(0, 7);
  const freezesUsed = used.get(thisMonth) ?? 0;
  return { days, studiedToday, freezesUsed, freezesLeft: Math.max(0, perMonth - freezesUsed) };
}

export const xpOf = (reviewCount: number) => reviewCount * XP_PER_REVIEW;

/** Ô lịch nhiệt: `weeks` tuần gần nhất, kết thúc ở hôm nay */
export function heatmapCells(counts: ReadonlyMap<string, number>, todayKey: string, weeks = 26) {
  const n = weeks * 7;
  return Array.from({ length: n }, (_, i) => {
    const key = addDays(todayKey, i - n + 1);
    return { key, count: counts.get(key) ?? 0 };
  });
}

/** Mức màu 0–4 theo tứ phân vị của các ngày có học (ngày nhiều lượt bất thường không làm nhạt cả lịch) */
export function heatLevel(count: number, nonZero: readonly number[]): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  const s = [...nonZero].sort((a, b) => a - b);
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 1;
  if (count <= q(0.25)) return 1;
  if (count <= q(0.5)) return 2;
  if (count <= q(0.75)) return 3;
  return 4;
}

export interface RetentionRow {
  facet: Facet;
  /** Số lượt ôn thẻ đã thuộc (state Review) trong cửa sổ */
  n: number;
  /** Tỉ lệ nhớ thực tế (không phải Again), null khi chưa có lượt nào */
  rate: number | null;
  target: number;
}

/**
 * Tỉ lệ nhớ thực tế so với mục tiêu: chỉ tính lượt ôn của thẻ đang ở trạng thái Review
 * (bỏ lượt học mới/học lại vì không đo trí nhớ dài hạn), trong `days` ngày gần nhất.
 */
export function retentionByFacet(
  logs: readonly { facet: Facet; rating: number; reviewedAt: string; revlog: { state: number } }[],
  targets: Record<Facet, number>,
  now: Date,
  days = 30,
): RetentionRow[] {
  const from = now.getTime() - days * DAY;
  return (['recognize', 'cloze', 'produce'] as const).map((facet) => {
    const xs = logs.filter((l) => l.facet === facet && l.revlog.state === 2 && Date.parse(l.reviewedAt) >= from);
    const ok = xs.filter((l) => l.rating > 1).length;
    return { facet, n: xs.length, rate: xs.length ? ok / xs.length : null, target: targets[facet] };
  });
}

// ---- Giờ nhắc (docs/03 mục 8) ----

/** Lần tới của "HH:mm" sau `now` (hôm nay nếu chưa qua, không thì ngày mai) */
export function nextAt(hhmm: string, now: Date): Date {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
  if (t.getTime() <= now.getTime()) t.setDate(t.getDate() + 1);
  return t;
}

export interface RemindInput {
  /** 0 = nhắc chính, 1 = nhắc cứu */
  index: number;
  now: Date;
  studiedToday: boolean;
  lastStudyAt: Date | null;
  remaining: number;
}

/** null = không nhắc; ngược lại là lý do/kiểu nhắc */
export function reminderFor(r: RemindInput): 'main' | 'rescue' | null {
  if (r.remaining <= 0) return null; // đã ôn hết thẻ đến hạn và cụm mới = đạt mục tiêu ngày
  if (r.lastStudyAt && r.now.getTime() - r.lastStudyAt.getTime() < 60 * 60_000) return null;
  if (r.index === 0) return 'main';
  return r.studiedToday ? null : 'rescue';
}

/** Vòng mục tiêu ngày: phần đã làm / (đã làm + còn lại trong hàng đợi hôm nay) */
export function goalProgress(doneToday: number, remaining: number): number {
  const total = doneToday + remaining;
  return total === 0 ? 0 : doneToday / total;
}
