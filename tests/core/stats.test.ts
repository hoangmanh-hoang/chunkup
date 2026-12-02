import { describe, expect, it } from 'vitest';
import {
  addDays,
  dailyCounts,
  goalProgress,
  heatLevel,
  heatmapCells,
  nextAt,
  reminderFor,
  retentionByFacet,
  streakOf,
  xpOf,
} from '../../src/core/stats';

const set = (...k: string[]) => new Set(k);

describe('ngày & lịch nhiệt', () => {
  it('addDays qua tháng/năm', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('lượt ôn lúc 3:00 sáng tính vào hôm trước', () => {
    const m = dailyCounts(
      [
        { reviewedAt: new Date(2026, 11, 2, 3, 0).toISOString() },
        { reviewedAt: new Date(2026, 11, 2, 5, 0).toISOString() },
      ],
      4,
    );
    expect(Object.fromEntries(m)).toEqual({ '2026-12-01': 1, '2026-12-02': 1 });
  });
  it('lịch nhiệt 26 tuần kết thúc hôm nay; mức màu theo tứ phân vị', () => {
    const cells = heatmapCells(new Map([['2026-12-02', 5]]), '2026-12-02');
    expect(cells).toHaveLength(182);
    expect(cells.at(-1)).toEqual({ key: '2026-12-02', count: 5 });
    const nz = [1, 2, 3, 4, 100];
    expect([0, 1, 3, 4, 100].map((c) => heatLevel(c, nz))).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('chuỗi ngày có ngày nghỉ phép', () => {
  it('học liền 3 ngày, hôm nay chưa học: chuỗi vẫn 3', () => {
    expect(streakOf(set('2026-11-29', '2026-11-30', '2026-12-01'), '2026-12-02')).toMatchObject({
      days: 3,
      studiedToday: false,
    });
  });
  it('bỏ 1 ngày được lấp bằng phép; bỏ 3 ngày trong tháng thì đứt', () => {
    const s = streakOf(set('2026-12-02', '2026-12-04', '2026-12-05'), '2026-12-05');
    expect(s).toMatchObject({ days: 3, freezesUsed: 1, freezesLeft: 1 });
    const broken = streakOf(set('2026-12-01', '2026-12-05'), '2026-12-05');
    expect(broken).toMatchObject({ days: 1, freezesUsed: 0, freezesLeft: 2 });
  });
  it('phép tính theo tháng của ngày bị bỏ', () => {
    const s = streakOf(set('2026-11-27', '2026-11-30', '2026-12-02'), '2026-12-02');
    // bỏ 28, 29/11 (2 phép tháng 11) và 1/12 (1 phép tháng 12)
    expect(s).toMatchObject({ days: 3, freezesUsed: 1 });
  });
  it('chưa học ngày nào', () => {
    expect(streakOf(set(), '2026-12-02')).toMatchObject({ days: 0, freezesUsed: 0, freezesLeft: 2 });
  });
});

describe('XP, tỉ lệ nhớ, nhắc', () => {
  it('+10 XP mỗi lượt, không phụ thuộc điểm', () => expect(xpOf(34)).toBe(340));
  it('tỉ lệ nhớ chỉ tính thẻ Review trong 30 ngày', () => {
    const now = new Date('2026-12-02T10:00:00Z');
    const L = (facet: 'recognize' | 'cloze', rating: number, state: number, daysAgo = 1) => ({
      facet,
      rating,
      revlog: { state },
      reviewedAt: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(),
    });
    const rows = retentionByFacet(
      [L('recognize', 3, 2), L('recognize', 1, 2), L('recognize', 3, 0), L('recognize', 1, 2, 40), L('cloze', 4, 2)],
      { recognize: 0.9, cloze: 0.88, produce: 0.85 },
      now,
    );
    expect(rows.map((r) => [r.facet, r.n, r.rate])).toEqual([
      ['recognize', 2, 0.5],
      ['cloze', 1, 1],
      ['produce', 0, null],
    ]);
  });
  it('nextAt: hôm nay nếu chưa qua, không thì mai', () => {
    const now = new Date(2026, 11, 2, 20, 0);
    expect(nextAt('21:30', now)).toEqual(new Date(2026, 11, 2, 21, 30));
    expect(nextAt('19:30', now)).toEqual(new Date(2026, 11, 3, 19, 30));
  });
  it('luật nhắc: tối đa 2, nhắc cứu chỉ khi hôm nay chưa học, không nhắc khi vừa học/hết việc', () => {
    const now = new Date(2026, 11, 2, 19, 30);
    const base = { now, studiedToday: false, lastStudyAt: null, remaining: 10 };
    expect(reminderFor({ ...base, index: 0 })).toBe('main');
    expect(reminderFor({ ...base, index: 1 })).toBe('rescue');
    expect(reminderFor({ ...base, index: 1, studiedToday: true, lastStudyAt: new Date(2026, 11, 2, 8) })).toBeNull();
    expect(reminderFor({ ...base, index: 0, remaining: 0 })).toBeNull();
    expect(reminderFor({ ...base, index: 0, lastStudyAt: new Date(2026, 11, 2, 19, 0) })).toBeNull();
    expect(goalProgress(15, 5)).toBe(0.75);
    expect(goalProgress(0, 0)).toBe(0);
  });
});
