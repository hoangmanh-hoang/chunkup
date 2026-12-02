// Cá nhân hoá tham số FSRS từ log của chính mình + so FSRS-6 với FSRS-7 (docs/03 mục 9, GĐ 11a).
//
// Vì sao tự viết thay vì dùng bộ tối ưu chính thức (fsrs-rs / py-fsrs):
// - Bản Python cần PyTorch (~2 GB), bản Rust phải dựng wasm riêng — quá nặng cho 1 người dùng.
// - Ở đây chỉ cần: chấm điểm dự đoán (log loss, RMSE theo ô) và tìm w tốt hơn trên phần huấn luyện,
//   rồi **chỉ nhận** w mới nếu nó tốt hơn trên phần kiểm tra (đúng tiêu chí docs/03 mục 9).
// - Tìm kiếm theo từng toạ độ (coordinate search) chậm hơn gradient nhưng không cần đạo hàm,
//   đủ nhanh với vài nghìn lượt ôn.
import { DefaultScheduler } from 'ts-fsrs';
import { clipFSRS6Parameters, FSRS6_DEFAULT_WEIGHTS } from 'ts-fsrs/models/fsrs-6';
import type { Rating } from './index';

const DAY_MS = 86_400_000;
/** Dưới mức này kết quả tối ưu chưa đáng tin (docs/03 mục 9) */
export const MIN_REVIEWS = 1000;
/** Tỉ lệ thẻ để riêng làm phần kiểm tra */
export const TEST_SHARE = 0.2;

export type ModelVersion = 'FSRS-6' | 'FSRS-7';

export interface SeqLog {
  rating: Rating;
  /** ISO */
  reviewedAt: string;
}
/** Toàn bộ lịch sử ôn của một thẻ (một kỹ năng của một cụm) */
export interface ReviewSeq {
  cardId: string;
  logs: SeqLog[];
}

export interface Metrics {
  /** Số lượt ôn được chấm (cách lần trước ≥ 1 ngày) */
  n: number;
  logLoss: number;
  /** RMSE theo ô: chia dự đoán R thành 20 ô, so R trung bình với tỉ lệ nhớ thật */
  rmse: number;
}

/** Hàm dự đoán: chạy lại lịch sử, trả R dự đoán ngay trước mỗi lượt ôn đủ điều kiện chấm */
export interface Predictor {
  version: ModelVersion;
  weights: readonly number[];
  predict(seq: ReviewSeq): { r: number; recalled: boolean }[];
}

export async function makePredictor(version: ModelVersion, weights?: readonly number[]): Promise<Predictor> {
  const f = await DefaultScheduler({
    version,
    enableFuzz: false,
    enableShortTerm: true,
    learningSteps: [],
    relearningSteps: [],
    ...(weights ? { weights } : {}),
  });
  const model = f.model as unknown as {
    config: { weights: readonly number[] };
    forgettingCurve(card: unknown, elapsedDays: number): number;
  };
  return {
    version,
    weights: model.config.weights,
    predict(seq) {
      const logs = [...seq.logs].sort((a, b) => a.reviewedAt.localeCompare(b.reviewedAt));
      const out: { r: number; recalled: boolean }[] = [];
      if (logs.length === 0) return out;
      // biome-ignore lint/suspicious/noExplicitAny: kiểu thẻ khác nhau giữa FSRS-6 và FSRS-7
      let card: any = f.newCard({ now: new Date((logs[0] as SeqLog).reviewedAt) });
      for (const l of logs) {
        const now = new Date(l.reviewedAt);
        if (card.lastReviewAt) {
          const elapsed = (now.getTime() - new Date(card.lastReviewAt).getTime()) / DAY_MS;
          // Lượt trong cùng ngày phản ánh bước học, không phải trí nhớ dài hạn → không chấm
          if (elapsed >= 1) out.push({ r: model.forgettingCurve(card, elapsed), recalled: l.rating > 1 });
        }
        card = f.review({ card, grade: l.rating, now }).card;
      }
      return out;
    },
  };
}

/** Chấm một bộ dự đoán trên danh sách thẻ */
export function evaluate(p: Predictor, seqs: readonly ReviewSeq[]): Metrics {
  const pts = seqs.flatMap((s) => p.predict(s));
  return metricsOf(pts);
}

export function metricsOf(pts: readonly { r: number; recalled: boolean }[]): Metrics {
  if (pts.length === 0) return { n: 0, logLoss: Number.NaN, rmse: Number.NaN };
  let loss = 0;
  const bins = Array.from({ length: 20 }, () => ({ n: 0, r: 0, y: 0 }));
  for (const { r, recalled } of pts) {
    const p = Math.min(1 - 1e-6, Math.max(1e-6, r));
    loss -= recalled ? Math.log(p) : Math.log(1 - p);
    const b = bins[Math.min(19, Math.floor(p * 20))] as { n: number; r: number; y: number };
    b.n++;
    b.r += p;
    b.y += recalled ? 1 : 0;
  }
  let se = 0;
  for (const b of bins) if (b.n) se += b.n * (b.r / b.n - b.y / b.n) ** 2;
  return { n: pts.length, logLoss: loss / pts.length, rmse: Math.sqrt(se / pts.length) };
}

/** Băm chuỗi (FNV-1a) → [0,1); chia thẻ ổn định, chạy lại vẫn ra cùng phần kiểm tra */
function unit(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  // trộn bit cuối (murmur3 fmix): FNV thuần cho bit cao gần giống nhau với chuỗi chỉ khác đuôi
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 2 ** 32;
}

export function splitSeqs(seqs: readonly ReviewSeq[], testShare = TEST_SHARE) {
  const train: ReviewSeq[] = [];
  const test: ReviewSeq[] = [];
  for (const s of seqs) (unit(s.cardId) < testShare ? test : train).push(s);
  return { train, test };
}

export interface OptimizeOptions {
  rounds?: number;
  /** Báo tiến độ (0..1) cho trang Lab */
  onProgress?: (done: number) => void;
}

/** Tìm w FSRS-6 giảm log loss trên `train`: thử ±bước cho từng tham số, bước giảm nửa sau mỗi vòng */
export async function optimizeFsrs6(train: readonly ReviewSeq[], opts: OptimizeOptions = {}): Promise<number[]> {
  const rounds = opts.rounds ?? 4;
  let best = [...FSRS6_DEFAULT_WEIGHTS];
  const lossOf = async (w: number[]) => evaluate(await makePredictor('FSRS-6', w), train).logLoss;
  let bestLoss = await lossOf(best);
  let step = 0.2;
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < best.length; i++) {
      for (const dir of [1, -1]) {
        const w = [...best];
        // bước tương đối theo độ lớn tham số; tham số gần 0 dùng bước tối thiểu
        const wi = w[i] as number;
        w[i] = wi + dir * step * Math.max(Math.abs(wi), 0.05);
        const cand = [...clipFSRS6Parameters(w)];
        if (cand[i] === best[i]) continue;
        const l = await lossOf(cand);
        if (l < bestLoss) {
          best = cand;
          bestLoss = l;
          break;
        }
      }
      opts.onProgress?.((round * best.length + i + 1) / (rounds * best.length));
    }
    step /= 2;
  }
  return best.map((x) => Math.round(x * 10000) / 10000);
}

export interface CompareRow {
  label: 'FSRS-6 mặc định' | 'FSRS-6 tối ưu' | 'FSRS-7 mặc định';
  weights: number[];
  train: Metrics;
  test: Metrics;
}

export interface CompareResult {
  totalReviews: number;
  enoughData: boolean;
  rows: CompareRow[];
  /** Chỉ nhận w mới khi log loss trên phần kiểm tra thấp hơn mặc định */
  tunedIsBetter: boolean;
  /** FSRS-7 có tốt hơn FSRS-6 (bản tốt nhất) trên phần kiểm tra không */
  fsrs7IsBetter: boolean;
}

export async function compareModels(seqs: readonly ReviewSeq[], opts: OptimizeOptions = {}): Promise<CompareResult> {
  const { train, test } = splitSeqs(seqs);
  const totalReviews = seqs.reduce((n, s) => n + s.logs.length, 0);
  const row = async (label: CompareRow['label'], v: ModelVersion, w?: readonly number[]): Promise<CompareRow> => {
    const p = await makePredictor(v, w);
    return { label, weights: [...p.weights], train: evaluate(p, train), test: evaluate(p, test) };
  };
  const tunedW = await optimizeFsrs6(train, opts);
  const d6 = await row('FSRS-6 mặc định', 'FSRS-6');
  const t6 = await row('FSRS-6 tối ưu', 'FSRS-6', tunedW);
  const d7 = await row('FSRS-7 mặc định', 'FSRS-7');
  const rows = [d6, t6, d7];
  const tunedIsBetter = t6.test.n > 0 && t6.test.logLoss < d6.test.logLoss;
  const best6 = tunedIsBetter ? t6 : d6;
  return {
    totalReviews,
    enoughData: totalReviews >= MIN_REVIEWS,
    rows,
    tunedIsBetter,
    fsrs7IsBetter: d7.test.n > 0 && d7.test.logLoss < best6.test.logLoss,
  };
}
