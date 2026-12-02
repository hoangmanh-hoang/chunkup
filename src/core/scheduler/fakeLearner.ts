// Người học giả cho test và nút "Thử với dữ liệu giả" ở trang Lab (GĐ 11a). Không ghi DB.
import { FSRS6_DEFAULT_WEIGHTS } from 'ts-fsrs/models/fsrs-6';
import type { Rating } from './index';
import { makePredictor, type ReviewSeq } from './optimize';

const DAY = 86_400_000;

/** RNG cố định để test tái lập được */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * "Người học giả": trí nhớ thật theo FSRS-6 với bộ w khác mặc định (quên nhanh hơn),
 * ôn theo lịch 3–4 ngày cố định; nhớ hay quên rút ngẫu nhiên theo R thật.
 */
export async function fakeLearner(cards: number, reviewsPerCard: number, seed = 1): Promise<ReviewSeq[]> {
  const trueW = [...FSRS6_DEFAULT_WEIGHTS];
  trueW[2] = 0.8; // S ban đầu khi "Good" thấp hơn nhiều so với mặc định 2.3
  trueW[8] = 1.2; // tăng S sau khi nhớ chậm hơn
  const truth = await makePredictor('FSRS-6', trueW);
  const rand = rng(seed);
  const seqs: ReviewSeq[] = [];
  for (let c = 0; c < cards; c++) {
    const seq: ReviewSeq = { cardId: `card-${c}`, logs: [] };
    let t = Date.UTC(2026, 0, 1) + c * 3_600_000;
    seq.logs.push({ rating: 3, reviewedAt: new Date(t).toISOString() });
    for (let k = 1; k < reviewsPerCard; k++) {
      t += (3 + (k % 2)) * DAY;
      const pts = truth.predict({
        cardId: seq.cardId,
        logs: [...seq.logs, { rating: 3, reviewedAt: new Date(t).toISOString() }],
      });
      const r = pts.at(-1)?.r ?? 1;
      const rating: Rating = rand() < r ? 3 : 1;
      seq.logs.push({ rating, reviewedAt: new Date(t).toISOString() });
    }
    seqs.push(seq);
  }
  return seqs;
}
