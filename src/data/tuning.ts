// Dữ liệu cho tối ưu tham số FSRS (GĐ 11a): gom log theo thẻ, lưu/bỏ bộ w riêng.
import type { ReviewSeq } from '../core/scheduler/optimize';
import type { ChunkUpDB } from './db';
import { makeRepos } from './repositories';

export const makeTuning = (db: ChunkUpDB) => {
  const repos = makeRepos(db);
  return {
    /** Lịch sử ôn theo từng thẻ (log chỉ thêm nên đây là toàn bộ lịch sử thật) */
    async seqs(): Promise<ReviewSeq[]> {
      const by = new Map<string, ReviewSeq>();
      await db.reviewLogs.each((l) => {
        let s = by.get(l.cardId);
        if (!s) {
          s = { cardId: l.cardId, logs: [] };
          by.set(l.cardId, s);
        }
        s.logs.push({ rating: l.rating, reviewedAt: l.reviewedAt });
      });
      return [...by.values()];
    },
    current: async () => (await repos.settingsRepo.get()).fsrsWeights ?? null,
    /** null = quay về tham số chuẩn */
    apply: (weights: number[] | null, now: Date) => repos.settingsRepo.update({ fsrsWeights: weights }, now),
  };
};
