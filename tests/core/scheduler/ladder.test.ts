import { describe, expect, it } from 'vitest';
import { makeSchedulers, type Rating } from '../../../src/core/scheduler';
import { isMastered, LADDER, type LadderCard, levelOf, planLadder } from '../../../src/core/scheduler/ladder';
import { DEFAULT_SETTINGS } from '../../../src/core/settings';
import type { Facet, FsrsCard } from '../../../src/core/types';

const T0 = new Date('2026-12-02T08:00:00.000Z');
// Bảng it.each dựng thẻ lúc gom test, nên bộ lập lịch phải sẵn từ trước (await cấp module)
const s = await makeSchedulers(DEFAULT_SETTINGS, { fuzz: false });

/** Thẻ thật đã ôn, rồi đặt độ bền S cụ thể để kiểm đúng ngưỡng */
function card(facet: Facet, stability: number, retired = false): LadderCard {
  const sch = s[facet];
  const mem: FsrsCard = { ...sch.review(sch.newCard(T0), 3, T0).card, stability };
  return { facet, mem, retired };
}
const fresh = (facet: Facet): LadderCard => ({ facet, mem: s[facet].newCard(T0), retired: false });
const plan = (cards: LadderCard[], produceRatings: Rating[] = [], produceR = 0.95, settings = DEFAULT_SETTINGS) =>
  planLadder({ cards, produceRatings, produceR, settings });

describe('Mở khoá (docs/03 mục 2.1)', () => {
  it('cloze chỉ mở khi S(recognize) ≥ 3', () => {
    expect(plan([card('recognize', 2.99)]).unlock).toEqual([]);
    expect(plan([card('recognize', 3)]).unlock).toEqual(['cloze']);
  });
  it('thẻ recognize chưa ôn lần nào thì không mở gì', () => {
    expect(plan([fresh('recognize')]).unlock).toEqual([]);
  });
  it('produce chỉ mở khi S(cloze) ≥ 10', () => {
    expect(plan([card('recognize', 50), card('cloze', 9.99)]).unlock).toEqual([]);
    expect(plan([card('recognize', 50), card('cloze', 10)]).unlock).toEqual(['produce']);
  });
  it('đã có thẻ thì không mở lại', () => {
    expect(plan([card('recognize', 50), card('cloze', 50), card('produce', 1)]).unlock).toEqual([]);
  });
});

describe('Gộp kỹ năng (docs/03 mục 2.2)', () => {
  it('recognize nghỉ khi S(cloze) ≥ 21', () => {
    expect(plan([card('recognize', 50), card('cloze', 20.9)]).retire).toEqual([]);
    expect(plan([card('recognize', 50), card('cloze', 21)]).retire).toEqual(['recognize']);
  });
  it('cloze nghỉ khi S(produce) ≥ 21', () => {
    expect(plan([card('recognize', 50, true), card('cloze', 50), card('produce', 21)]).retire).toEqual(['cloze']);
  });
  it('thẻ đã nghỉ không bị cho nghỉ lại; một chiều: kỹ năng trên tụt S thì kỹ năng dưới vẫn nghỉ', () => {
    const p = plan([card('recognize', 50, true), card('cloze', 5)]);
    expect(p.retire).toEqual([]);
    expect(p.unretire).toEqual([]);
  });
});

describe('Cấp độ (docs/03 mục 4)', () => {
  it.each([
    ['Hạt: chưa học', [fresh('recognize')], 0],
    ['Mầm: đang học nhận diện', [card('recognize', 2)], 1],
    ['Chồi: đã mở điền cụm', [card('recognize', 9), fresh('cloze')], 2],
    ['Cây non: đã mở tự viết', [card('recognize', 9), card('cloze', 12), fresh('produce')], 3],
    ['Cây lớn: S(produce) ≥ 30', [card('produce', 30)], 4],
    ['Ra hoa: S(produce) ≥ 120', [card('produce', 120)], 5],
  ] as const)('%s', (_n, cards, level) => {
    expect(levelOf([...cards], [3, 3, 3])).toBe(level);
  });
  it('không có thẻ nào = cấp 0', () => {
    expect(levelOf([], [])).toBe(0);
  });
});

describe('Nhớ như in (docs/03 mục 4)', () => {
  const p365 = () => card('produce', 365);
  it('đạt khi S(produce) ≥ 365 và 3 lần gần nhất không có Again', () => {
    expect(isMastered(p365().mem, [1, 3, 3, 3])).toBe(true);
    expect(isMastered(card('produce', 364.9).mem, [3, 3, 3])).toBe(false);
    expect(isMastered(p365().mem, [3, 1, 3])).toBe(false);
    expect(isMastered(p365().mem, [3, 3])).toBe(false); // chưa đủ 3 lần
    expect(isMastered(p365().mem, [2, 2, 4])).toBe(true); // Hard vẫn tính là nhớ
  });
  it('retireOnMastery: mọi thẻ còn hoạt động đều nghỉ', () => {
    const p = plan([card('recognize', 50, true), card('cloze', 400), p365()], [3, 3, 3]);
    expect(p.level).toBe('mastered');
    expect(p.retire.sort()).toEqual(['cloze', 'produce']);
  });
  it('tắt retireOnMastery thì vẫn ôn tiếp', () => {
    const p = plan([p365()], [3, 3, 3], 0.95, { ...DEFAULT_SETTINGS, retireOnMastery: false });
    expect(p.retire).toEqual([]);
  });
});

describe('Kiểm tra lại khi R < 0.80 (docs/03 mục 4)', () => {
  const retired = () => [card('recognize', 50, true), card('cloze', 400, true), card('produce', 586, true)] as const;
  it('R ≥ 0.80: nghỉ tiếp', () => {
    expect(plan([...retired()], [3, 3, 3], 0.8)).toMatchObject({ retire: [], unretire: [] });
  });
  it('R < 0.80: bật lại đúng thẻ produce', () => {
    expect(plan([...retired()], [3, 3, 3], 0.79)).toMatchObject({ retire: [], unretire: ['produce'] });
  });
  it('recheckBelowR = null: không bao giờ kiểm tra lại', () => {
    const settings = { ...DEFAULT_SETTINGS, recheckBelowR: null };
    expect(plan([...retired()], [3, 3, 3], 0.1, settings).unretire).toEqual([]);
  });
  it('kiểm tra lại mà NHỚ: lần tính sau cho nghỉ tiếp', () => {
    const [r, c, p] = retired();
    const back = plan([r, c, { ...p, retired: false }], [3, 3, 3, 3], 0.99);
    expect(back.retire).toEqual(['produce']);
  });
  it('kiểm tra lại mà QUÊN: hết "nhớ như in", ôn tiếp bình thường', () => {
    const [r, c, p] = retired();
    const after = s.produce.review(p.mem, 1, new Date(T0.getTime() + 5 * 365 * 86_400_000)).card;
    const back = plan([r, c, { facet: 'produce', mem: after, retired: false }], [3, 3, 3, 1], 0.99);
    expect(back.mastered).toBe(false);
    expect(back.retire).toEqual([]);
    expect(back.level).not.toBe('mastered');
  });
  it('produce đang nghỉ nhưng không còn đạt (dữ liệu lệch) thì bật lại', () => {
    expect(plan([card('produce', 586, true)], [3, 3, 1], 0.99).unretire).toEqual(['produce']);
  });
});

describe('Ngưỡng đúng docs/03', () => {
  it('giữ nguyên số đã chốt', () => {
    expect(LADDER).toEqual({
      unlockCloze: 3,
      unlockProduce: 10,
      retireLower: 21,
      bigTree: 30,
      bloom: 120,
      mastery: 365,
      masteryCleanStreak: 3,
    });
  });
});
