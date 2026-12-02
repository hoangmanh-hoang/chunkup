import { cardRowSchema, reviewLogRowSchema } from '../../core/schemas';
import type { CardRow, Facet, FsrsCard, FsrsRevlog, ReviewLogRow } from '../../core/types';
import type { ChunkUpDB } from '../db';

export interface ReviewInput {
  cardId: string;
  /** Kết quả `review()` của ts-fsrs */
  nextMem: FsrsCard;
  revlog: FsrsRevlog;
  auto: boolean;
  durationMs: number;
  hints: number;
  answer?: string;
  correct?: boolean;
  exampleIdx?: number;
}

export const makeLogsRepo = (db: ChunkUpDB) => ({
  /** Ghi log và trạng thái thẻ mới trong MỘT giao dịch: hoặc có cả hai, hoặc không có gì */
  async recordReview(input: ReviewInput, now: Date): Promise<{ card: CardRow; log: ReviewLogRow }> {
    const { nextMem, revlog, cardId, ...rest } = input;
    const at = now.toISOString();
    return db.transaction('rw', db.cards, db.reviewLogs, async () => {
      const old = await db.cards.get(cardId);
      if (!old || old.deletedAt) throw new Error(`Không có thẻ ${cardId}`);
      // Hai tab cùng ôn một thẻ: lần ghi sau tính từ trạng thái cũ nên phải từ chối
      if (nextMem.reps !== old.mem.reps + 1) throw new Error(`Thẻ ${cardId} đã được ôn ở nơi khác`);
      const card = cardRowSchema.parse({
        ...old,
        mem: nextMem,
        dueAt: nextMem.dueAt.toISOString(),
        lastExampleIdx: input.exampleIdx ?? old.lastExampleIdx,
        updatedAt: at,
      });
      const log = reviewLogRowSchema.parse({
        ...rest,
        id: crypto.randomUUID(),
        cardId,
        noteId: old.noteId,
        facet: old.facet,
        reviewedAt: revlog.reviewTime.toISOString(),
        rating: revlog.rating,
        revlog,
        createdAt: at,
      });
      await db.cards.put(card);
      await db.reviewLogs.add(log);
      return { card, log };
    });
  },

  count: (): Promise<number> => db.reviewLogs.count(),
  listByCard: (cardId: string): Promise<ReviewLogRow[]> =>
    db.reviewLogs.where('cardId').equals(cardId).sortBy('reviewedAt'),
  /** Khoảng [from, to) */
  listBetween: (from: Date, to: Date): Promise<ReviewLogRow[]> =>
    db.reviewLogs.where('reviewedAt').between(from.toISOString(), to.toISOString()).toArray(),

  /** Thời gian (ms) của tối đa `limit` câu ĐÚNG gần nhất của một kỹ năng, cũ → mới (để tính trung vị) */
  async recentCorrectMs(facet: Facet, limit = 50): Promise<number[]> {
    const rows = await db.reviewLogs
      .orderBy('reviewedAt')
      .reverse()
      .filter((l) => l.facet === facet && l.rating >= 2)
      .limit(limit)
      .toArray();
    return rows.map((l) => l.durationMs).reverse();
  },
});
