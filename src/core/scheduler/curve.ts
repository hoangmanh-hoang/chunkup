// Công thức FSRS-6 viết lại bằng tay (docs/03 mục 1.2), CHỈ để vẽ biểu đồ ở Lab và để test đối chiếu.
// Lập lịch thật luôn đi qua ts-fsrs (index.ts), không dùng các hàm này.

/** w₂₀ mặc định của FSRS-6 (ts-fsrs 6.0.1) */
export const DEFAULT_DECAY = 0.1542;

const factorOf = (decay: number) => 0.9 ** (-1 / decay) - 1;

/** R(t, S): xác suất còn nhớ sau t ngày kể từ lần ôn trước, với độ bền S ngày */
export function retrievability(elapsedDays: number, stability: number, decay = DEFAULT_DECAY): number {
  if (stability <= 0) return 0;
  return (1 + (factorOf(decay) * Math.max(0, elapsedDays)) / stability) ** -decay;
}

/** I(r, S) chưa làm tròn: số ngày để R rơi xuống đúng r. Với r = 0.9 thì I = S. */
export function intervalDays(desiredRetention: number, stability: number, decay = DEFAULT_DECAY): number {
  return (stability / factorOf(decay)) * (desiredRetention ** (-1 / decay) - 1);
}
