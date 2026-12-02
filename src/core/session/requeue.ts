// Thẻ sai quay lại trong phiên — có giới hạn (báo cáo nghiên cứu 2026-12-02, đề xuất #4).
// Học lại nhiều phiên (successive relearning): đúng 1 lần mỗi ngày là đủ, lặp thêm trong cùng ngày
// lợi ích giảm dần (Rawson & Dunlosky; Rohrer 2005) mà tốn ngân sách 30 phút.
import type { Rng } from './prompt';

/** Sai đến lần thứ 3 trong ngày thì xem đáp án rồi để FSRS hẹn lại, không hỏi lại hôm nay */
export const MAX_FAILS_PER_DAY = 3;

/**
 * Sau lần sai thứ `failsToday` (đã tính lần vừa rồi): chèn lại sau bao nhiêu thẻ, hoặc null = để mai.
 * Lần 1: 3–5 thẻ · lần 2: 8–12 thẻ (giãn ra để lần hỏi lại thật sự là nhớ lại) · lần 3: để mai.
 */
export function failRequeueGap(failsToday: number, rng: Rng): number | null {
  if (failsToday >= MAX_FAILS_PER_DAY) return null;
  if (failsToday <= 1) return 3 + Math.floor(rng() * 3);
  return 8 + Math.floor(rng() * 5);
}

/** Thẻ đúng nhưng còn ở bước học trong ngày (sắp đến hạn) thì quay lại sau 3–5 thẻ */
export const learningRequeueGap = (rng: Rng): number => 3 + Math.floor(rng() * 3);
