import { default_w } from 'ts-fsrs';
import { beforeAll, describe, expect, it } from 'vitest';
import { makeSchedulers, type Rating, type SchedulerPort, type Schedulers } from '../../../src/core/scheduler';
import { intervalDays, retrievability } from '../../../src/core/scheduler/curve';
import { DEFAULT_SETTINGS } from '../../../src/core/settings';
import type { FsrsCard } from '../../../src/core/types';

const T0 = new Date('2026-12-02T08:00:00.000Z');
const DAY = 86_400_000;

/** Ôn đúng hạn theo chuỗi điểm, trả các khoảng ôn (phút) và thẻ cuối */
function run(sch: SchedulerPort, ratings: Rating[]) {
  let card = sch.newCard(T0);
  let now = T0;
  const gaps: number[] = [];
  const cards: FsrsCard[] = [];
  for (const r of ratings) {
    card = sch.review(card, r, now).card;
    gaps.push((card.dueAt.getTime() - now.getTime()) / 60_000);
    cards.push(card);
    now = card.dueAt;
  }
  return { gaps, cards };
}
const days = (min: number) => min / 1440;

/** Làm 1 bộ lập lịch theo r và bước học, tắt fuzz */
async function one(r: number, steps: '1m10m' | 'none') {
  const s = await makeSchedulers(
    { model: 'FSRS-6', retention: { recognize: r, cloze: r, produce: r } },
    { fuzz: false, learningSteps: { recognize: steps === 'none' ? [] : ['1m', '10m'] } },
  );
  return s.recognize;
}

describe('Công thức FSRS-6 (docs/03 mục 1.2, 11)', () => {
  it.each([0.1, 0.1542, 0.3, 0.5, 0.8])('R(S, S) = 0.9 với w20 = %s', (decay) => {
    for (const s of [0.5, 1, 7, 30, 365]) expect(retrievability(s, s, decay)).toBeCloseTo(0.9, 6);
  });
  it('I(0.9, S) = S trước khi làm tròn; tỉ lệ I/S khớp bảng mục 1.3', () => {
    for (const s of [1, 7, 30, 365]) expect(intervalDays(0.9, s)).toBeCloseTo(s, 6);
    expect(intervalDays(0.8, 1)).toBeCloseTo(3.32, 2);
    expect(intervalDays(0.85, 1)).toBeCloseTo(1.91, 2);
    expect(intervalDays(0.95, 1)).toBeCloseTo(0.4, 2);
  });
  it('công thức tự viết khớp ts-fsrs (kể cả w20 khác mặc định)', async () => {
    for (const decay of [0.1542, 0.5]) {
      const weights = default_w.map((w, i) => (i === 20 ? decay : w));
      const s = (await makeSchedulers(DEFAULT_SETTINGS, { fuzz: false, weights })).produce;
      let card = s.newCard(T0);
      card = s.review(card, 3, T0).card;
      for (const d of [0, 1, 5, 30, 200]) {
        const at = new Date(T0.getTime() + d * DAY);
        expect(s.retrievability(card, at)).toBeCloseTo(retrievability(d, card.stability, decay), 6);
      }
    }
  });
});

describe('Chuỗi tham chiếu docs/03 mục 1.4 (±1 ngày)', () => {
  it('r = 0.90, bước học 1m/10m: 10m → 2d → 11d → 46d → 163d → 498d', async () => {
    const { gaps } = run(await one(0.9, '1m10m'), [3, 3, 3, 3, 3, 3]);
    expect(gaps[0]).toBe(10);
    for (const [i, d] of [2, 11, 46, 163, 498].entries())
      expect(Math.abs(days(gaps[i + 1] ?? 0) - d)).toBeLessThanOrEqual(1);
  });
  it('r = 0.90, không bước học: 3d → 14d → 57d → 196d → 586d', async () => {
    const { gaps } = run(await one(0.9, 'none'), [3, 3, 3, 3, 3]);
    for (const [i, d] of [3, 14, 57, 196, 586].entries())
      expect(Math.abs(days(gaps[i] ?? 0) - d)).toBeLessThanOrEqual(1);
  });
  it('r = 0.85, bước học 1m/10m: 10m → 4d → 31d → 174d → 776d', async () => {
    const { gaps } = run(await one(0.85, '1m10m'), [3, 3, 3, 3, 3]);
    expect(gaps[0]).toBe(10);
    for (const [i, d] of [4, 31, 174, 776].entries())
      expect(Math.abs(days(gaps[i + 1] ?? 0) - d)).toBeLessThanOrEqual(1);
  });
  it('r = 0.85, không bước học: 4d → 31d → 173d → 773d', async () => {
    const { gaps } = run(await one(0.85, 'none'), [3, 3, 3, 3]);
    for (const [i, d] of [4, 31, 173, 773].entries()) expect(Math.abs(days(gaps[i] ?? 0) - d)).toBeLessThanOrEqual(1);
  });
  it('r = 0.90: Good×3 → Again → Good×4 = 3d 14d 57d 10m 3d 8d 19d 42d; D từ 2.1 lên 7.3', async () => {
    const { gaps, cards } = run(await one(0.9, 'none'), [3, 3, 3, 1, 3, 3, 3, 3]);
    expect(gaps[3]).toBe(10);
    for (const [i, d] of [3, 14, 57, null, 3, 8, 19, 42].entries()) {
      if (d !== null) expect(Math.abs(days(gaps[i] ?? 0) - d)).toBeLessThanOrEqual(1);
    }
    expect(cards[0]?.difficulty).toBeCloseTo(2.1, 1);
    expect(cards[3]?.difficulty).toBeGreaterThan(7); // ngay sau Again: D vọt lên
    expect(cards[7]?.difficulty).toBeCloseTo(7.3, 1);
  });
});

describe('Hành vi bắt buộc (docs/03 mục 11)', () => {
  let s: Schedulers;
  beforeAll(async () => {
    s = await makeSchedulers(DEFAULT_SETTINGS, { fuzz: false });
  });

  it('cùng trạng thái: khoảng ôn sau Easy > Good > Hard', () => {
    for (const facet of ['recognize', 'cloze', 'produce'] as const) {
      const sch = s[facet];
      let card = sch.newCard(T0);
      for (let i = 0; i < 3; i++) card = sch.review(card, 3, card.dueAt).card;
      const at = card.dueAt;
      const [hard, good, easy] = ([2, 3, 4] as const).map((r) => sch.review(card, r, at).card.dueAt.getTime());
      expect(easy).toBeGreaterThan(good ?? 0);
      expect(good).toBeGreaterThan(hard ?? 0);
    }
  });

  it('Again: S giảm, lapses + 1, vào học lại 10 phút', () => {
    const sch = s.produce;
    let card = sch.newCard(T0);
    for (let i = 0; i < 3; i++) card = sch.review(card, 3, card.dueAt).card;
    const at = card.dueAt;
    const after = sch.review(card, 1, at).card;
    expect(after.stability).toBeLessThan(card.stability);
    expect(after.lapses).toBe(card.lapses + 1);
    expect(after.state).toBe(3);
    expect(after.dueAt.getTime() - at.getTime()).toBe(10 * 60_000);
  });

  it('không sửa thẻ đầu vào; revlog giữ trạng thái TRƯỚC khi ôn', () => {
    const card = s.recognize.newCard(T0);
    const copy = structuredClone(card);
    const { revlog } = s.recognize.review(card, 3, T0);
    expect(card).toEqual(copy);
    expect(revlog).toMatchObject({ rating: 3, state: 0, cardId: card.cardId });
  });

  it('độ nhớ mong muốn theo kỹ năng: 0.85 / 0.85 / 0.90; cloze và produce không có bước học', () => {
    expect([s.recognize, s.cloze, s.produce].map((x) => x.desiredRetention)).toEqual([0.85, 0.85, 0.9]);
    expect(s.recognize.review(s.recognize.newCard(T0), 3, T0).card.state).toBe(1);
    expect(s.cloze.review(s.cloze.newCard(T0), 3, T0).card.state).toBe(2);
  });

  it('R: thẻ mới = 0; ngay sau ôn = 1; giảm dần theo thời gian', () => {
    const card = s.produce.review(s.produce.newCard(T0), 3, T0).card;
    expect(s.produce.retrievability(s.produce.newCard(T0), T0)).toBe(0);
    expect(s.produce.retrievability(card, T0)).toBeCloseTo(1, 6);
    const r = [1, 5, 30].map((d) => s.produce.retrievability(card, new Date(T0.getTime() + d * DAY)));
    expect(r[0]).toBeGreaterThan(r[1] ?? 1);
    expect(r[1]).toBeGreaterThan(r[2] ?? 1);
  });

  it('có fuzz: khoảng ôn dài bị xê dịch nhưng không quá ±10%', async () => {
    const fz = await makeSchedulers(DEFAULT_SETTINGS);
    let card = s.produce.newCard(T0);
    for (let i = 0; i < 3; i++) card = s.produce.review(card, 3, card.dueAt).card;
    const at = card.dueAt;
    const base = s.produce.review(card, 3, at).card.scheduledDays;
    const fuzzed = new Set(
      Array.from(
        { length: 20 },
        () => fz.produce.review({ ...card, cardId: crypto.randomUUID() }, 3, at).card.scheduledDays,
      ),
    );
    for (const d of fuzzed) expect(Math.abs(d - base) / base).toBeLessThanOrEqual(0.1);
    // Mặc định phải bật fuzz để các cụm học cùng ngày không dồn đến hạn cùng một ngày
    expect(fuzzed.size).toBeGreaterThan(1);
  });

  it('FSRS-7 chưa bật', async () => {
    await expect(makeSchedulers({ ...DEFAULT_SETTINGS, model: 'FSRS-7' })).rejects.toThrow('Chưa hỗ trợ');
  });
});
