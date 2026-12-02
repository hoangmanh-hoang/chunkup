import { vi } from '../strings.vi';
/** Dạng sóng từ mảng đỉnh âm lượng 0..1 (vẽ bằng SVG, chồng 2 sóng nếu có `compare`) */
export function Waveform({
  peaks,
  compare,
  height = 56,
}: {
  peaks: readonly number[];
  compare?: readonly number[];
  height?: number;
}) {
  const W = 300;
  const max = Math.max(0.01, ...peaks, ...(compare ?? []));
  const bars = (p: readonly number[], cls: string) =>
    p.map((v, i) => {
      const h = Math.max(1, (v / max) * (height - 4));
      const w = W / p.length;
      return (
        <rect
          // biome-ignore lint/suspicious/noArrayIndexKey: cột sóng chỉ có vị trí, không có danh tính
          key={`${cls}-${i}`}
          className={cls}
          x={i * w}
          y={(height - h) / 2}
          width={Math.max(1, w - 1)}
          height={h}
          rx={1}
        />
      );
    });
  return (
    <svg
      viewBox={`0 0 ${W} ${height}`}
      className="h-14 w-full"
      role="img"
      aria-label={vi.waveform}
      data-testid="waveform"
    >
      {compare && bars(compare, 'fill-gray-300')}
      {bars(peaks, 'fill-sky opacity-80')}
    </svg>
  );
}
