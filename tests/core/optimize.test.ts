import { describe, expect, it } from 'vitest';
import { fakeLearner } from '../../src/core/scheduler/fakeLearner';
import {
  type CompareRow,
  compareModels,
  evaluate,
  makePredictor,
  metricsOf,
  splitSeqs,
} from '../../src/core/scheduler/optimize';

describe('đánh giá dự đoán', () => {
  it('log loss và RMSE đúng công thức trên ví dụ nhỏ', () => {
    const m = metricsOf([
      { r: 0.9, recalled: true },
      { r: 0.9, recalled: false },
    ]);
    expect(m.n).toBe(2);
    expect(m.logLoss).toBeCloseTo((-Math.log(0.9) - Math.log(0.1)) / 2, 6);
    expect(m.rmse).toBeCloseTo(0.4, 6); // cùng ô: |0.9 − 0.5|
  });

  it('không chấm lượt ôn trong cùng ngày', async () => {
    const p = await makePredictor('FSRS-6');
    const pts = p.predict({
      cardId: 'x',
      logs: [
        { rating: 3, reviewedAt: '2026-01-01T08:00:00Z' },
        { rating: 3, reviewedAt: '2026-01-01T09:00:00Z' },
        { rating: 3, reviewedAt: '2026-01-04T09:00:00Z' },
      ],
    });
    expect(pts).toHaveLength(1);
  });

  it('chia train/test ổn định theo cardId', () => {
    const seqs = Array.from({ length: 200 }, (_, i) => ({ cardId: `c${i}`, logs: [] }));
    const a = splitSeqs(seqs);
    const b = splitSeqs(seqs);
    expect(a.test.map((s) => s.cardId)).toEqual(b.test.map((s) => s.cardId));
    expect(a.test.length).toBeGreaterThan(20);
    expect(a.test.length).toBeLessThan(70);
  });

  it('FSRS-7 chạy được trên cùng dữ liệu', async () => {
    const seqs = await fakeLearner(20, 5);
    const m = evaluate(await makePredictor('FSRS-7'), seqs);
    expect(m.n).toBe(80);
    expect(Number.isFinite(m.logLoss)).toBe(true);
  });
});

describe('tối ưu tham số', () => {
  it('tìm được w tốt hơn mặc định trên phần kiểm tra khi trí nhớ thật khác mặc định', async () => {
    const seqs = await fakeLearner(150, 8);
    const res = await compareModels(seqs, { rounds: 2 });
    const [d6, t6] = res.rows as [CompareRow, CompareRow];
    expect(res.totalReviews).toBe(1200);
    expect(res.enoughData).toBe(true);
    expect(t6.train.logLoss).toBeLessThan(d6.train.logLoss);
    expect(res.tunedIsBetter).toBe(true);
    expect(t6.test.logLoss).toBeLessThan(d6.test.logLoss);
  }, 60_000);
});
