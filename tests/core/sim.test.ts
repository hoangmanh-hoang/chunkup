import { describe, expect, it } from 'vitest';
import { makeSchedulers } from '../../src/core/scheduler';
import { DEFAULT_SETTINGS } from '../../src/core/settings';
import { simulateLoad } from '../../src/core/sim/load';

const schedulers = await makeSchedulers(DEFAULT_SETTINGS, { fuzz: false });
const MS = { recognize: 6000, cloze: 10_000, produce: 21_500 };
const run = (days: number, seed = 7) =>
  simulateLoad({
    days,
    start: new Date(2026, 11, 2),
    settings: DEFAULT_SETTINGS,
    schedulers,
    msPerReview: MS,
    librarySize: 2000,
    seed,
  });

describe('Mô phỏng tải 90 ngày (docs/08 GĐ 3: không vượt quá nhiều so với ngân sách)', () => {
  const days = run(90);
  it('ngày đầu học đủ 10 cụm mới', () => {
    expect(days[0]?.newCount).toBe(10);
  });
  it('số phút/ngày trung bình ≤ ngân sách, ngày cao nhất ≤ 1,5 × ngân sách', () => {
    const avg = days.reduce((s, d) => s + d.minutes, 0) / days.length;
    const peak = Math.max(...days.map((d) => d.minutes));
    expect(avg).toBeLessThanOrEqual(30);
    expect(peak).toBeLessThanOrEqual(45);
  });
  it('bộ điều tiết hoạt động: về sau số cụm mới giảm dưới 10', () => {
    expect(days.slice(60).some((d) => d.newCount < 10)).toBe(true);
    expect(days.at(-1)?.learned).toBeGreaterThan(300);
  });
  it('cùng hạt giống → cùng kết quả', () => {
    expect(run(20, 3)).toEqual(run(20, 3));
  });
});

describe('Tiện ích trang Lab', async () => {
  const { forecastFromCards, parseScenario } = await import('../../src/core/sim/load');
  it('parseScenario', () => {
    expect(parseScenario('gg-g a/e 2')).toEqual([3, 3, 3, 1, 4, 2]);
  });
  it('forecastFromCards: thẻ quá hạn dồn vào hôm nay, thẻ chưa ôn bỏ qua, ngoài 30 ngày bỏ qua', () => {
    const days = [0, 1, 2].map((d) => new Date(2026, 11, 2 + d, 4));
    const mk = (dueAt: Date, reps = 1) => ({ facet: 'recognize' as const, mem: { dueAt, reps } });
    const out = forecastFromCards(
      [
        mk(new Date(2026, 11, 1)),
        mk(new Date(2026, 11, 3, 5)),
        mk(new Date(2026, 11, 3, 5), 0),
        mk(new Date(2027, 0, 30)),
      ],
      days,
      { recognize: 60_000, cloze: 1, produce: 1 },
    );
    expect(out).toEqual([1, 1, 0]);
  });
});
