import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_MEDIAN_MS } from '../../../src/core/grading';
import { studyDay } from '../../../src/core/queue';
import { makeSchedulers, type Rating, type Schedulers } from '../../../src/core/scheduler';
import { retrievability } from '../../../src/core/scheduler/curve';
import { forecastFromCards, parseScenario, type SimDay, simulateLoad } from '../../../src/core/sim/load';
import type { Facet, FsrsCard, Settings } from '../../../src/core/types';
import { cardsRepo, settingsRepo } from '../../../src/data/repositories';
import { LineChart, type Series } from '../../../src/ui/charts/LineChart';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.labScheduler;
// Bảng màu đã kiểm định (skill dataviz): 3 slot đầu cho so sánh; dải xanh 5 bậc cho đường cong theo S
const SERIES = ['#2a78d6', '#eb6834', '#1baf7a'] as const;
const BLUE_RAMP = ['#86b6ef', '#5598e7', '#2a78d6', '#1c5cab', '#104281'] as const;
const DAY = 86_400_000;

const fmtDays = (d: number) =>
  d < 1 / 24 ? `${Math.round(d * 1440)}m` : d < 1 ? `${Math.round(d * 24)}h` : `${Math.round(d)}d`;
const fmtPct = (y: number) => `${Math.round(y * 100)}%`;

interface Step {
  n: number;
  rating: Rating;
  intervalDays: number;
  s: number;
  d: number;
}

function runScenario(sch: Schedulers['recognize'], ratings: Rating[]): Step[] {
  const t0 = new Date(2026, 11, 2, 9);
  let card: FsrsCard = sch.newCard(t0);
  let now = t0;
  return ratings.map((rating, i) => {
    card = sch.review(card, rating, now).card;
    const step = {
      n: i + 1,
      rating,
      intervalDays: (card.dueAt.getTime() - now.getTime()) / DAY,
      s: card.stability,
      d: card.difficulty,
    };
    now = card.dueAt;
    return step;
  });
}

export function LabScheduler() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [scenario, setScenario] = useState('GGGAGGGG');
  const [steps, setSteps] = useState(false);
  const [byR, setByR] = useState<Record<string, Schedulers['recognize']> | null>(null);
  const [sim, setSim] = useState<SimDay[] | null>(null);
  const [real, setReal] = useState<{ x: number; y: number }[] | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    settingsRepo.get().then(setSettings, (e: unknown) => setErr(String(e)));
  }, []);

  // Bộ lập lịch tắt fuzz để biểu đồ tái lập được; đổi "bước học" thì dựng lại
  useEffect(() => {
    let alive = true;
    Promise.all(
      [0.85, 0.9, 0.95].map((r) =>
        makeSchedulers(
          { model: 'FSRS-6', retention: { recognize: r, cloze: r, produce: r } },
          { fuzz: false, learningSteps: { recognize: steps ? ['1m', '10m'] : [] } },
        ).then((s) => [String(r), s.recognize] as const),
      ),
    ).then(
      (list) => alive && setByR(Object.fromEntries(list)),
      (e: unknown) => setErr(String(e)),
    );
    return () => {
      alive = false;
    };
  }, [steps]);

  // Mô phỏng 90 ngày + dự báo 30 ngày từ dữ liệu thật
  useEffect(() => {
    if (!settings) return;
    let alive = true;
    (async () => {
      const schedulers = await makeSchedulers(settings, { fuzz: true });
      const now = new Date();
      const today = studyDay(now, settings.dayStartsAtHour);
      const days = simulateLoad({
        days: 90,
        start: today.start,
        settings,
        schedulers,
        msPerReview: DEFAULT_MEDIAN_MS,
        librarySize: 2000,
      });
      const starts = Array.from({ length: 30 }, (_, i) => new Date(today.start.getTime() + i * DAY));
      const cards = await cardsRepo.listDue(new Date(today.start.getTime() + 30 * DAY));
      const mins = forecastFromCards(cards, starts, DEFAULT_MEDIAN_MS as Record<Facet, number>);
      if (!alive) return;
      setSim(days);
      setReal(cards.length ? mins.map((y, x) => ({ x, y })) : []);
    })().catch((e: unknown) => setErr(String(e)));
    return () => {
      alive = false;
    };
  }, [settings]);

  const ratings = useMemo(() => parseScenario(scenario), [scenario]);
  const scen = useMemo(() => (byR?.['0.9'] ? runScenario(byR['0.9'], ratings) : []), [byR, ratings]);
  const cmp: Series[] = useMemo(
    () =>
      byR
        ? (['0.85', '0.9', '0.95'] as const).map((r, i) => ({
            name: `r = ${Number(r).toFixed(2)}`,
            color: SERIES[i] ?? '#2a78d6',
            markers: true,
            points: runScenario(byR[r] as Schedulers['recognize'], ratings).map((s) => ({ x: s.n, y: s.intervalDays })),
          }))
        : [],
    [byR, ratings],
  );

  const curves: Series[] = [1, 7, 30, 180, 365].map((s, i) => ({
    name: `S = ${s}d`,
    color: BLUE_RAMP[i] ?? '#2a78d6',
    points: Array.from({ length: 81 }, (_, k) => ({ x: k * 5, y: retrievability(k * 5, s) })),
  }));
  const budget = settings?.dailyBudgetMin ?? 30;
  const avg = sim ? sim.reduce((a, d) => a + d.minutes, 0) / sim.length : 0;
  const peak = sim ? Math.max(...sim.map((d) => d.minutes)) : 0;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5 px-6 py-8">
      <a href="#/" className="text-sm text-muted hover:text-ink">
        {vi.labData.back}
      </a>
      <h1 className="text-2xl font-bold">📈 {t.title}</h1>
      <p className="text-muted">{t.intro}</p>
      {err && <p className="text-coral">{vi.labData.error(err)}</p>}

      <LineChart
        title={t.curveTitle}
        series={curves}
        xLabel={t.daysSinceReview}
        yLabel="R"
        formatX={(x) => `${x}d`}
        formatY={fmtPct}
        yMin={0}
        yMax={1}
        refLines={[{ y: 0.9, label: 'R = 90%' }]}
        note={t.curveNote}
      />

      <section className="card flex flex-col gap-3">
        <h2 className="font-semibold">{t.scenarioTitle}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            {t.scenarioInput}
            <input
              className="rounded-xl border border-line px-3 py-2 font-mono tracking-widest"
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              data-testid="scenario"
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={steps} onChange={(e) => setSteps(e.target.checked)} />
            {t.learningSteps}
          </label>
        </div>
        <p className="text-sm text-muted">{t.scenarioHelp}</p>
        <table className="w-full text-right text-sm tabular-nums" data-testid="scenario-table">
          <thead className="text-muted">
            <tr>
              <th className="px-2 text-left font-medium">{t.colN}</th>
              <th className="px-2 text-left font-medium">{t.colRating}</th>
              <th className="px-2 font-medium">{t.colInterval}</th>
              <th className="px-2 font-medium">S</th>
              <th className="px-2 font-medium">D</th>
            </tr>
          </thead>
          <tbody>
            {scen.map((s) => (
              <tr key={s.n} className="border-t border-line">
                <td className="px-2 text-left">{s.n}</td>
                <td className="px-2 text-left">{t.ratingName[s.rating]}</td>
                <td className="px-2 font-semibold">{fmtDays(s.intervalDays)}</td>
                <td className="px-2">{s.s.toFixed(2)}</td>
                <td className="px-2">{s.d.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-muted">{t.scenarioRef}</p>
      </section>

      {scen.length > 0 && (
        <LineChart
          title={t.scenarioChart}
          series={[
            {
              name: t.colInterval,
              color: SERIES[0],
              markers: true,
              points: scen.map((s) => ({ x: s.n, y: s.intervalDays })),
            },
            {
              name: t.stability,
              color: SERIES[1],
              markers: true,
              dashed: true,
              points: scen.map((s) => ({ x: s.n, y: s.s })),
            },
          ]}
          xLabel={t.colN}
          yLabel={t.daysLog}
          formatX={(x) => `#${x}`}
          formatY={fmtDays}
          yLog
          note={t.scenarioChartNote}
        />
      )}

      {cmp.length > 0 && (
        <LineChart
          title={t.compareTitle}
          series={cmp}
          xLabel={t.colN}
          yLabel={t.daysLog}
          formatX={(x) => `#${x}`}
          formatY={fmtDays}
          yLog
          note={t.compareNote}
        />
      )}

      {sim && (
        <LineChart
          title={t.simTitle}
          series={[{ name: t.simSeries, color: SERIES[0], points: sim.map((d) => ({ x: d.day + 1, y: d.minutes })) }]}
          xLabel={t.day}
          yLabel={t.minutes}
          formatX={(x) => `${x}`}
          formatY={(y) => `${Math.round(y)}′`}
          yMin={0}
          refLines={[
            { y: budget, label: t.budget(budget) },
            { y: budget * 1.5, label: t.rescue },
          ]}
          note={t.simNote(avg, peak, sim.at(-1)?.learned ?? 0)}
        />
      )}

      {real && real.length > 0 ? (
        <LineChart
          title={t.realTitle}
          series={[
            { name: t.realSeries, color: SERIES[0], markers: true, points: real.map((p) => ({ x: p.x + 1, y: p.y })) },
          ]}
          xLabel={t.day}
          yLabel={t.minutes}
          formatX={(x) => `${x}`}
          formatY={(y) => `${y.toFixed(1)}′`}
          yMin={0}
          refLines={[{ y: budget, label: t.budget(budget) }]}
        />
      ) : (
        real && <p className="card text-sm text-muted">{t.realEmpty}</p>
      )}
    </div>
  );
}
