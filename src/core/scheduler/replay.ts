// Đồng bộ nhiều máy (docs/02 mục 7): log chỉ thêm, nên gộp log của hai máy, sắp theo thời gian rồi
// chạy lại FSRS từ thẻ mới là ra đúng trạng thái thẻ — không có xung đột "máy nào thắng".
import type { FsrsCard } from '../types';
import type { Rating, SchedulerPort } from './index';

export interface ReplayLog {
  reviewedAt: string;
  rating: Rating;
}

export function replayCard(port: SchedulerPort, createdAt: Date, cardId: string, logs: readonly ReplayLog[]): FsrsCard {
  const sorted = [...logs].sort((a, b) => a.reviewedAt.localeCompare(b.reviewedAt));
  let card: FsrsCard = { ...port.newCard(createdAt), cardId };
  for (const l of sorted) card = { ...port.review(card, l.rating, new Date(l.reviewedAt)).card, cardId };
  return card;
}
