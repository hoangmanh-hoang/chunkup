// Thang kỹ năng (docs/03 mục 2 và 4): mở khoá, gộp kỹ năng, cấp độ, "nhớ như in", kiểm tra lại.
// Hàm thuần: nhận trạng thái thẻ của MỘT note, trả về việc cần làm; phần ghi DB do nơi gọi lo.
import type { Facet, FsrsCard, Settings } from '../types';
import type { Rating } from './index';

/** Ngưỡng theo docs/03 (đơn vị: ngày độ bền S). Đổi số nào phải hỏi chủ dự án trước. */
export const LADDER = {
  unlockCloze: 3, // S(recognize) ≥ 3 → mở cloze
  unlockProduce: 10, // S(cloze) ≥ 10 → mở produce
  retireLower: 21, // S(kỹ năng trên) ≥ 21 → kỹ năng ngay dưới nghỉ
  bigTree: 30, // cấp 4
  bloom: 120, // cấp 5
  mastery: 365, // ⭐ nhớ như in
  masteryCleanStreak: 3, // 3 lần ôn produce gần nhất không có Again
} as const;

export type Level = 0 | 1 | 2 | 3 | 4 | 5 | 'mastered';

export interface LadderCard {
  facet: Facet;
  mem: FsrsCard;
  retired: boolean;
}

export interface LadderInput {
  /** Các thẻ còn sống (chưa xoá mềm) của note */
  cards: LadderCard[];
  /** Điểm các lần ôn produce, cũ → mới */
  produceRatings: Rating[];
  settings: Pick<Settings, 'retireOnMastery' | 'recheckBelowR'>;
  /** R hiện tại của thẻ produce (từ SchedulerPort.retrievability) */
  produceR: number;
}

export interface LadderPlan {
  level: Level;
  mastered: boolean;
  /** Kỹ năng cần tạo thẻ mới */
  unlock: Facet[];
  /** Thẻ đang hoạt động cần cho nghỉ */
  retire: Facet[];
  /** Thẻ đang nghỉ cần ôn lại (kiểm tra lại sau khi "nhớ như in") */
  unretire: Facet[];
}

const stab = (c: LadderCard | undefined) => (c && c.mem.reps > 0 ? c.mem.stability : 0);

/** ⭐ khi S(produce) ≥ 365 và 3 lần ôn produce gần nhất không có Again */
export function isMastered(produce: FsrsCard | undefined, produceRatings: Rating[]): boolean {
  if (!produce || produce.reps === 0 || produce.stability < LADDER.mastery) return false;
  const last = produceRatings.slice(-LADDER.masteryCleanStreak);
  return last.length === LADDER.masteryCleanStreak && last.every((r) => r !== 1);
}

export function levelOf(cards: LadderCard[], produceRatings: Rating[]): Level {
  const by = (f: Facet) => cards.find((c) => c.facet === f);
  const produce = by('produce');
  if (isMastered(produce?.mem, produceRatings)) return 'mastered';
  if (produce) {
    const s = stab(produce);
    if (s >= LADDER.bloom) return 5;
    if (s >= LADDER.bigTree) return 4;
    return 3;
  }
  if (by('cloze')) return 2;
  const recognize = by('recognize');
  return recognize && recognize.mem.reps > 0 ? 1 : 0;
}

export function planLadder({ cards, produceRatings, settings, produceR }: LadderInput): LadderPlan {
  const by = (f: Facet) => cards.find((c) => c.facet === f);
  const [recognize, cloze, produce] = [by('recognize'), by('cloze'), by('produce')];
  const mastered = isMastered(produce?.mem, produceRatings);
  const unlock: Facet[] = [];
  const retire = new Set<Facet>();
  const unretire: Facet[] = [];

  // Mở khoá: chỉ mở khi kỹ năng dưới còn đang hoạt động hoặc đã nghỉ vì kỹ năng trên đã có
  if (!cloze && stab(recognize) >= LADDER.unlockCloze) unlock.push('cloze');
  if (cloze && !produce && stab(cloze) >= LADDER.unlockProduce) unlock.push('produce');

  // Gộp kỹ năng: một chiều. Kỹ năng trên có lúc tụt S cũng không bật lại kỹ năng dưới,
  // vì ôn kỹ năng trên đã luyện luôn kỹ năng dưới.
  if (recognize && stab(cloze) >= LADDER.retireLower) retire.add('recognize');
  if (cloze && stab(produce) >= LADDER.retireLower) retire.add('cloze');

  if (mastered && settings.retireOnMastery) {
    for (const c of cards) retire.add(c.facet);
    // Đã nghỉ hẳn: khi R rơi dưới ngưỡng thì cho ôn lại produce MỘT lần.
    // Nhớ → lần tính sau lại mastered và nghỉ tiếp; quên → hết mastered, học tiếp bình thường.
    const threshold = settings.recheckBelowR;
    if (produce?.retired && threshold !== null && produceR < threshold) {
      retire.delete('produce');
      unretire.push('produce');
    }
  } else if (produce?.retired && !retire.has('produce')) {
    // Thẻ produce đang nghỉ mà không còn đạt "nhớ như in" (vừa quên khi kiểm tra lại) → ôn tiếp
    unretire.push('produce');
  }

  return {
    level: levelOf(cards, produceRatings),
    mastered,
    unlock,
    retire: [...retire].filter((f) => !by(f)?.retired),
    unretire,
  };
}
