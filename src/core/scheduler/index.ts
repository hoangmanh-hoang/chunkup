// Bọc ts-fsrs 6 sau một interface riêng (docs/03 mục 1.5–1.6).
// Phần còn lại của app chỉ biết SchedulerPort, nên sau này so/đổi sang FSRS-7 (GĐ 11a) chỉ sửa file này.
import { DefaultScheduler, type StepUnit } from 'ts-fsrs';
import { fsrsCardSchema, fsrsRevlogSchema } from '../schemas';
import type { Facet, FsrsCard, FsrsRevlog, Settings } from '../types';

const DAY_MS = 86_400_000;

export type Rating = 1 | 2 | 3 | 4;

export interface SchedulerPort {
  readonly facet: Facet;
  readonly desiredRetention: number;
  /** Thẻ mới, đến hạn ngay tại `now` */
  newCard(now: Date): FsrsCard;
  /** Không sửa thẻ đầu vào; trả thẻ mới + revlog để ghi log */
  review(card: FsrsCard, rating: Rating, now: Date): { card: FsrsCard; revlog: FsrsRevlog };
  /** R lúc `now` (0 với thẻ chưa ôn lần nào) */
  retrievability(card: FsrsCard, now: Date): number;
}

export type Schedulers = Record<Facet, SchedulerPort>;

/** Bước học theo kỹ năng (docs/03 mục 2.4): chỉ recognize có bước học trong ngày */
const LEARNING_STEPS: Record<Facet, StepUnit[]> = { recognize: ['1m', '10m'], cloze: [], produce: [] };

export interface SchedulerOptions {
  /** Tắt để test và trang Lab ra kết quả tái lập được */
  fuzz?: boolean;
  /** Ghi đè bước học (dùng cho test bảng tham chiếu docs/03 mục 1.4) */
  learningSteps?: Partial<Record<Facet, StepUnit[]>>;
  /** Bộ tham số riêng (GĐ 11a); mặc định là tham số chuẩn của ts-fsrs */
  weights?: readonly number[];
}

export async function makeSchedulers(
  settings: Pick<Settings, 'model' | 'retention' | 'fsrsWeights'>,
  options: SchedulerOptions = {},
): Promise<Schedulers> {
  if (settings.model !== 'FSRS-6') {
    // FSRS-7 chỉ bật sau khi so trên log thật (docs/03 mục 1.5, GĐ 11a)
    throw new Error(`Chưa hỗ trợ mô hình ${settings.model}`);
  }
  const weights = options.weights ?? settings.fsrsWeights ?? undefined;
  const make = async (facet: Facet): Promise<SchedulerPort> => {
    const desiredRetention = settings.retention[facet];
    const fsrs = await DefaultScheduler({
      version: 'FSRS-6',
      enableShortTerm: true,
      relearningSteps: ['10m'],
      enableFuzz: options.fuzz ?? true,
      maximumInterval: 3650,
      desiredRetention,
      learningSteps: options.learningSteps?.[facet] ?? LEARNING_STEPS[facet],
      ...(weights ? { weights } : {}),
    });
    return {
      facet,
      desiredRetention,
      // Đi qua schema để có đúng kiểu FsrsCard (cardId là chuỗi UUID) và chặn sớm nếu ts-fsrs đổi định dạng
      newCard: (now) => fsrsCardSchema.parse(fsrs.newCard({ now })),
      review(card, rating, now) {
        const out = fsrs.review({ card, grade: rating, now });
        return { card: fsrsCardSchema.parse(out.card), revlog: fsrsRevlogSchema.parse(out.revlog) };
      },
      retrievability(card, now) {
        if (!card.lastReviewAt) return 0;
        const elapsed = Math.max(0, (now.getTime() - card.lastReviewAt.getTime()) / DAY_MS);
        return fsrs.model.forgettingCurve(card, elapsed);
      },
    };
  };
  const [recognize, cloze, produce] = await Promise.all([make('recognize'), make('cloze'), make('produce')]);
  return { recognize, cloze, produce };
}
