import { type ReactNode, useId, useMemo, useState } from 'react';
import { vi } from '../strings.vi';

// Biểu đồ đường SVG tự vẽ (không thêm thư viện). Theo skill dataviz: một trục y, nét 2px,
// điểm ≥ 8px, lưới mờ, chú giải khi ≥ 2 đường + nhãn ngay cuối đường, đường dọc dò theo chuột,
// tooltip liệt kê mọi đường, và bảng số liệu để đọc không cần di chuột.

export interface Series {
  name: string;
  color: string;
  points: { x: number; y: number }[];
  dashed?: boolean;
  markers?: boolean;
}

export interface LineChartProps {
  title: string;
  series: Series[];
  xLabel: string;
  yLabel: string;
  formatX: (x: number) => string;
  formatY: (y: number) => string;
  yLog?: boolean;
  yMin?: number;
  yMax?: number;
  /** Đường tham chiếu ngang (ngân sách...) */
  refLines?: { y: number; label: string }[];
  note?: ReactNode;
}

const W = 720;
const H = 300;
const M = { top: 30, right: 130, bottom: 40, left: 56 };
/** Khoảng cách tối thiểu giữa các nhãn ở mép phải (px) để không đè lên nhau */
const LABEL_GAP = 13;

function niceTicks(lo: number, hi: number, count = 5): number[] {
  const span = hi - lo || 1;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) ?? mag * 10;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

export function LineChart(p: LineChartProps) {
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const xs = useMemo(
    () => [...new Set(p.series.flatMap((s) => s.points.map((pt) => pt.x)))].sort((a, b) => a - b),
    [p.series],
  );
  const ys = p.series.flatMap((s) => s.points.map((pt) => pt.y)).filter((y) => !p.yLog || y > 0);
  const refYs = (p.refLines ?? []).map((r) => r.y);
  const xMin = xs[0] ?? 0;
  const xMax = xs.at(-1) ?? 1;
  const rawMin = p.yMin ?? (p.yLog ? Math.min(...ys) : Math.min(0, ...ys));
  const rawMax = p.yMax ?? Math.max(...ys, ...refYs, p.yLog ? 1 : 0);

  const tr = (v: number) => (p.yLog ? Math.log10(Math.max(v, 1e-9)) : v);
  const lo = p.yLog ? Math.floor(tr(rawMin)) : rawMin;
  const hi = p.yLog ? Math.ceil(tr(rawMax)) : rawMax * 1.05;
  const sx = (x: number) => M.left + ((x - xMin) / (xMax - xMin || 1)) * (W - M.left - M.right);
  const sy = (y: number) => H - M.bottom - ((tr(y) - lo) / (hi - lo || 1)) * (H - M.top - M.bottom);
  const yTicks = p.yLog ? Array.from({ length: hi - lo + 1 }, (_, i) => 10 ** (lo + i)) : niceTicks(lo, hi);
  const xTicks = xs.length <= 12 ? xs : niceTicks(xMin, xMax, 8);

  function onMove(e: React.PointerEvent<SVGRectElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = xMin + ((e.clientX - r.left) / r.width) * (xMax - xMin);
    let best = 0;
    for (let i = 1; i < xs.length; i++) if (Math.abs((xs[i] ?? 0) - x) < Math.abs((xs[best] ?? 0) - x)) best = i;
    setHover(best);
  }
  const hx = hover === null ? null : (xs[hover] ?? null);

  // Nhãn ở mép phải (cuối mỗi đường + đường tham chiếu): đẩy giãn ra cho khỏi chồng lên nhau
  const endLabels = [
    ...p.series.flatMap((s) => {
      const last = s.points.filter((pt) => !p.yLog || pt.y > 0).at(-1);
      return last ? [{ key: `s-${s.name}`, text: s.name, y: sy(last.y) }] : [];
    }),
    ...(p.refLines ?? []).map((r) => ({ key: `r-${r.label}`, text: r.label, y: sy(r.y) })),
  ].sort((a, b) => a.y - b.y);
  for (let i = 1; i < endLabels.length; i++) {
    const prev = endLabels[i - 1];
    const cur = endLabels[i];
    if (prev && cur && cur.y - prev.y < LABEL_GAP) cur.y = prev.y + LABEL_GAP;
  }

  return (
    <figure className="card flex flex-col gap-3" aria-labelledby={`${id}-t`}>
      <figcaption id={`${id}-t`} className="font-semibold">
        {p.title}
      </figcaption>
      {p.series.length >= 2 && (
        <ul className="flex flex-wrap gap-4 text-sm text-muted">
          {p.series.map((s) => (
            <li key={s.name} className="flex items-center gap-2">
              <svg width="18" height="6" aria-hidden="true">
                <line
                  x1="0"
                  y1="3"
                  x2="18"
                  y2="3"
                  stroke={s.color}
                  strokeWidth="2"
                  strokeDasharray={s.dashed ? '4 3' : undefined}
                />
              </svg>
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={p.title}>
          {yTicks.map((t) => (
            <g key={`y${t}`}>
              <line x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} stroke="#ece6dc" strokeWidth="1" />
              <text x={M.left - 8} y={sy(t)} textAnchor="end" dominantBaseline="middle" fontSize="11" fill="#6b7280">
                {p.formatY(t)}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text key={`x${t}`} x={sx(t)} y={H - M.bottom + 18} textAnchor="middle" fontSize="11" fill="#6b7280">
              {p.formatX(t)}
            </text>
          ))}
          <text x={(M.left + W - M.right) / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="#6b7280">
            {p.xLabel}
          </text>
          <text x={M.left - 8} y={12} fontSize="11" fill="#6b7280">
            {p.yLabel}
          </text>
          {(p.refLines ?? []).map((r) => (
            <g key={r.label}>
              <line
                x1={M.left}
                x2={W - M.right}
                y1={sy(r.y)}
                y2={sy(r.y)}
                stroke="#6b7280"
                strokeWidth="1"
                strokeDasharray="5 4"
              />
            </g>
          ))}
          {p.series.map((s) => {
            const pts = s.points.filter((pt) => !p.yLog || pt.y > 0);
            const d = pts.map((pt, i) => `${i ? 'L' : 'M'}${sx(pt.x).toFixed(1)},${sy(pt.y).toFixed(1)}`).join('');
            return (
              <g key={s.name}>
                <path
                  d={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeDasharray={s.dashed ? '6 4' : undefined}
                />
                {s.markers &&
                  pts.map((pt) => (
                    <circle key={pt.x} cx={sx(pt.x)} cy={sy(pt.y)} r="4" fill={s.color} stroke="#fff" strokeWidth="2" />
                  ))}
              </g>
            );
          })}
          {endLabels.map((l) => (
            <text key={l.key} x={W - M.right + 8} y={l.y} dominantBaseline="middle" fontSize="11" fill="#1f2937">
              {l.text}
            </text>
          ))}
          {hx !== null && (
            <g pointerEvents="none">
              <line x1={sx(hx)} x2={sx(hx)} y1={M.top} y2={H - M.bottom} stroke="#9ca3af" strokeWidth="1" />
              {p.series.map((s) => {
                const pt = s.points.find((q) => q.x === hx);
                return pt && (!p.yLog || pt.y > 0) ? (
                  <circle key={s.name} cx={sx(hx)} cy={sy(pt.y)} r="5" fill={s.color} stroke="#fff" strokeWidth="2" />
                ) : null;
              })}
            </g>
          )}
          <rect
            x={M.left}
            y={M.top}
            width={W - M.left - M.right}
            height={H - M.top - M.bottom}
            fill="transparent"
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
        {hx !== null && (
          <div
            className="pointer-events-none absolute top-2 rounded-xl bg-white px-3 py-2 text-xs shadow-card"
            style={{ left: `${Math.min(70, (sx(hx) / W) * 100)}%` }}
            data-testid="tooltip"
          >
            <div className="mb-1 text-muted">{p.formatX(hx)}</div>
            {p.series.map((s) => {
              const pt = s.points.find((q) => q.x === hx);
              return pt ? (
                <div key={s.name} className="flex items-center gap-2">
                  <svg width="12" height="4" aria-hidden="true">
                    <line x1="0" y1="2" x2="12" y2="2" stroke={s.color} strokeWidth="2" />
                  </svg>
                  <strong className="tabular-nums">{p.formatY(pt.y)}</strong>
                  <span className="text-muted">{s.name}</span>
                </div>
              ) : null;
            })}
          </div>
        )}
      </div>
      {p.note && <div className="text-sm text-muted">{p.note}</div>}
      <details className="text-sm">
        <summary className="cursor-pointer text-muted">{vi.showDataTable}</summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="w-full text-right tabular-nums">
            <thead className="text-muted">
              <tr>
                <th className="px-2 text-left font-medium">{p.xLabel}</th>
                {p.series.map((s) => (
                  <th key={s.name} className="px-2 font-medium">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {xs.map((x) => (
                <tr key={x} className="border-t border-line">
                  <td className="px-2 text-left">{p.formatX(x)}</td>
                  {p.series.map((s) => {
                    const pt = s.points.find((q) => q.x === x);
                    return (
                      <td key={s.name} className="px-2">
                        {pt ? p.formatY(pt.y) : '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
