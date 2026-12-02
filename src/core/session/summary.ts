// Tổng kết phiên & XP (docs/07 mục 5). Hàm thuần.
import type { Rating } from '../scheduler';
import type { Level } from '../scheduler/ladder';

/**
 * XP như nhau cho mọi lượt ôn (báo cáo nghiên cứu 2026-12-02, đề xuất #1):
 * thưởng theo điểm làm giảm động lực (Deci và cộng sự, d = −0,88) và khiến người học muốn
 * tự chấm dễ cho mình — làm hỏng lịch ôn FSRS. Thưởng cho việc ĐÃ ÔN, không cho điểm cao.
 */
export const XP_PER_REVIEW = 10;
export const XP: Record<Rating, number> = { 1: XP_PER_REVIEW, 2: XP_PER_REVIEW, 3: XP_PER_REVIEW, 4: XP_PER_REVIEW };

export interface SessionEvent {
  rating: Rating;
  durationMs: number;
  levelBefore: Level;
  levelAfter: Level;
  chunk: string;
  isNew: boolean;
}

const rank = (l: Level) => (l === 'mastered' ? 6 : l);

export function summarize(events: readonly SessionEvent[]) {
  const levelUps = events.filter((e) => rank(e.levelAfter) > rank(e.levelBefore));
  return {
    reviews: events.length,
    correct: events.filter((e) => e.rating >= 2).length,
    wrong: events.filter((e) => e.rating === 1).length,
    newChunks: events.filter((e) => e.isNew).length,
    minutes: events.reduce((s, e) => s + e.durationMs, 0) / 60_000,
    xp: events.reduce((s, e) => s + XP[e.rating], 0),
    levelUps: levelUps.map((e) => ({ chunk: e.chunk, from: e.levelBefore, to: e.levelAfter })),
  };
}

export const leveledUp = (before: Level, after: Level) => rank(after) > rank(before);
export const LEVEL_ICON: Record<string, string> = {
  0: '🌰',
  1: '🌱',
  2: '🌿',
  3: '🪴',
  4: '🌳',
  5: '🌸',
  mastered: '🌟',
};
