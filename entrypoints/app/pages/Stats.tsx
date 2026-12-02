import { useCallback, useEffect, useState } from 'react';
import { LEVEL_ICON } from '../../../src/core/session/summary';
import { heatLevel } from '../../../src/core/stats';
import { statsService } from '../../../src/data/sessionService';
import { LineChart } from '../../../src/ui/charts/LineChart';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.statsPage;
type Overview = Awaited<ReturnType<typeof statsService.overview>>;
type Today = Awaited<ReturnType<typeof statsService.today>>;
type Storage = Awaited<ReturnType<typeof statsService.storage>>;

const HEAT = ['#ebedf0', '#c6f0a5', '#89e219', '#58cc02', '#3c8f00'];
const mb = (b: number) =>
  b < 1024 * 1024
    ? `${(b / 1024).toFixed(0)} KB`
    : b < 1024 ** 3
      ? `${(b / 1024 / 1024).toFixed(1)} MB`
      : `${(b / 1024 ** 3).toFixed(0)} GB`;

function Heatmap({ cells }: { cells: Overview['heatmap'] }) {
  const nz = cells.filter((c) => c.count > 0).map((c) => c.count);
  const S = 13;
  // Cột = tuần; hàng = thứ (cell đầu tiên căn theo thứ của nó)
  const firstDow = (new Date(`${cells[0]?.key}T00:00:00`).getDay() + 6) % 7;
  return (
    <svg
      viewBox={`0 0 ${Math.ceil((cells.length + firstDow) / 7) * S} ${7 * S}`}
      className="w-full"
      data-testid="heatmap"
    >
      <title>{vi.chartLabels.heat}</title>
      {cells.map((c, i) => {
        const k = i + firstDow;
        return (
          <rect
            key={c.key}
            x={Math.floor(k / 7) * S}
            y={(k % 7) * S}
            width={S - 2}
            height={S - 2}
            rx={2}
            fill={HEAT[heatLevel(c.count, nz)]}
          >
            <title>{`${c.key}: ${c.count}`}</title>
          </rect>
        );
      })}
    </svg>
  );
}

export function GoalRing({ value, size = 56 }: { value: number; size?: number }) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={vi.chartLabels.goal}
      data-testid="goal-ring"
    >
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eee" strokeWidth={8} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#58cc02"
        strokeWidth={8}
        strokeLinecap="round"
        strokeDasharray={`${c * value} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="54%" textAnchor="middle" fontSize={size / 4} fontWeight={700} fill="#3c3c3c">
        {Math.round(value * 100)}%
      </text>
    </svg>
  );
}

export function Stats() {
  const [o, setO] = useState<Overview | null>(null);
  const [today, setToday] = useState<Today | null>(null);
  const [st, setSt] = useState<Storage | null>(null);
  const [est, setEst] = useState<{ usage: number; quota: number } | null>(null);
  const [msg, setMsg] = useState('');

  const load = useCallback(() => {
    const now = new Date();
    statsService.overview(now).then(setO);
    statsService.today(now).then(setToday);
    statsService.storage().then(setSt);
    navigator.storage?.estimate().then((e) => setEst({ usage: e.usage ?? 0, quota: e.quota ?? 0 }));
  }, []);
  useEffect(load, [load]);

  const max = o ? Math.max(1, ...Object.values(o.levels)) : 1;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 p-6">
      <a href="#/" className="text-sm text-muted underline">
        ← {vi.appName}
      </a>
      <h1 className="text-2xl font-bold">{t.title}</h1>

      {today && (
        <section className="card flex flex-wrap items-center gap-6" data-testid="stats-today">
          <GoalRing value={today.goal} />
          <div>
            <p className="font-semibold">{today.remaining === 0 && today.doneToday > 0 ? t.goalDone : t.goal}</p>
            <p className="text-sm text-muted">
              {today.doneToday}/{today.doneToday + today.remaining}
            </p>
          </div>
          <div className="text-lg font-bold text-sun">{t.streak(today.streak.days)}</div>
          <div className="text-sm text-muted">{t.freezes(today.streak.freezesLeft)}</div>
          <div className="text-lg font-bold text-sun">{t.xp(today.xp)}</div>
        </section>
      )}

      {o && (
        <>
          <section className="card flex flex-col gap-2">
            <h2 className="font-semibold">{t.heatTitle}</h2>
            <Heatmap cells={o.heatmap} />
            <div className="flex items-center gap-1 text-xs text-muted">
              <span className="mr-auto" data-testid="heat-summary">
                {t.heatSummary(o.totalReviews, o.activeDays)}
              </span>
              {t.less}
              {HEAT.map((c) => (
                <span key={c} className="inline-block h-3 w-3 rounded-sm" style={{ background: c }} />
              ))}
              {t.more}
            </div>
          </section>

          <section className="card flex flex-col gap-2" data-testid="retention">
            <h2 className="font-semibold">{t.retentionTitle}</h2>
            {o.retention.map((r) => (
              <div key={r.facet} className="flex items-center gap-3 text-sm">
                <span className="w-24">{t.facet[r.facet]}</span>
                <div className="relative h-4 flex-1 rounded-full bg-gray-100">
                  {r.rate !== null && (
                    <div className="h-4 rounded-full bg-primary" style={{ width: `${r.rate * 100}%` }} />
                  )}
                  <div
                    className="absolute top-[-3px] h-[22px] w-0.5 bg-ink"
                    style={{ left: `${r.target * 100}%` }}
                    title={vi.chartLabels.goal}
                  />
                </div>
                <span className="w-40 text-right">
                  {r.rate === null ? t.noData : `${Math.round(r.rate * 100)}%`} / {Math.round(r.target * 100)}% · {r.n}
                </span>
              </div>
            ))}
            <p className="text-xs text-muted">{t.retentionNote}</p>
          </section>

          <LineChart
            title={t.forecastTitle}
            series={[
              {
                name: t.forecastSeries,
                color: '#1cb0f6',
                markers: true,
                points: o.forecast.map((y, x) => ({ x: x + 1, y })),
              },
            ]}
            refLines={[{ y: o.budgetMin, label: `${t.budget} ${o.budgetMin}′` }]}
            xLabel={vi.chartLabels.day}
            yLabel={vi.chartLabels.minutes}
            formatX={(x) => String(x)}
            formatY={(y) => (y < 10 ? y.toFixed(1) : y.toFixed(0))}
            yMin={0}
          />

          <section className="card flex flex-col gap-2" data-testid="levels">
            <h2 className="font-semibold">{t.levelsTitle}</h2>
            {Object.entries(o.levels).map(([k, v]) => (
              <div key={k} className="flex items-center gap-3 text-sm">
                <span className="w-8 text-xl">{LEVEL_ICON[k]}</span>
                <div className="h-4 flex-1">
                  <div
                    className="h-4 rounded-full bg-primary/70"
                    style={{ width: `${(v / max) * 100}%`, minWidth: v ? 4 : 0 }}
                  />
                </div>
                <span className="w-10 text-right">{v}</span>
              </div>
            ))}
          </section>
        </>
      )}

      {st && (
        <section className="card flex flex-col gap-2" data-testid="storage">
          <h2 className="font-semibold">{t.storageTitle}</h2>
          <p className="text-sm text-muted">{t.storageIntro}</p>
          {est && <p className="text-sm">{t.used(mb(est.usage), mb(est.quota))}</p>}
          <table className="text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th>{t.table}</th>
                <th className="text-right">{t.rows}</th>
              </tr>
            </thead>
            <tbody>
              {st.tables.map((r) => (
                <tr key={r.table} className="border-t border-line">
                  <td>{r.table}</td>
                  <td className="text-right">{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-sm" data-testid="audio-size">
            {t.audio(mb(st.audioBytes))}
          </p>
          <div>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={st.audioBytes === 0}
              onClick={async () => {
                if (!window.confirm(t.confirmClear)) return;
                setMsg(t.cleared(await statsService.clearAudio()));
                load();
              }}
            >
              {t.clearAudio}
            </button>
          </div>
          {msg && <p className="text-sm">{msg}</p>}
        </section>
      )}
    </div>
  );
}
