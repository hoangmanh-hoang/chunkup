import { useCallback, useEffect, useState } from 'react';
import { fakeLearner } from '../../../src/core/scheduler/fakeLearner';
import { type CompareResult, compareModels, MIN_REVIEWS } from '../../../src/core/scheduler/optimize';
import { tuningService } from '../../../src/data/sessionService';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.tuning;
const fmt = (x: number) => (Number.isFinite(x) ? x.toFixed(4) : '—');

/** Lab GĐ 11a: tối ưu tham số FSRS-6 từ log riêng + so với FSRS-7 (docs/03 mục 9) */
export function LabTuning() {
  const [total, setTotal] = useState<number | null>(null);
  const [custom, setCustom] = useState(false);
  const [res, setRes] = useState<(CompareResult & { fake: boolean }) | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [msg, setMsg] = useState('');

  const refresh = useCallback(async () => {
    const seqs = await tuningService.seqs();
    setTotal(seqs.reduce((n, s) => n + s.logs.length, 0));
    setCustom((await tuningService.current()) !== null);
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const run = async (fake: boolean) => {
    setMsg('');
    setRes(null);
    setProgress(0);
    const seqs = fake ? await fakeLearner(150, 8) : await tuningService.seqs();
    const r = await compareModels(seqs, { onProgress: setProgress });
    setProgress(null);
    setRes({ ...r, fake });
  };

  const tuned = res?.rows[1];
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
      <a href="#/" className="text-sm text-muted underline">
        {t.back}
      </a>
      <h1 className="text-2xl font-bold">{t.title}</h1>
      <p className="text-sm text-muted">{t.intro}</p>

      <section className="card flex flex-col gap-2">
        {total !== null && <p className="text-sm">{t.reviews(total)}</p>}
        {total !== null && total < MIN_REVIEWS && <p className="text-sm text-sun">{t.notEnough(MIN_REVIEWS)}</p>}
        <p className="text-sm" data-testid="tuning-current">
          {t.current(custom)}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" disabled={progress !== null} onClick={() => run(false)}>
            {t.runMine}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={progress !== null}
            data-testid="tuning-fake"
            onClick={() => run(true)}
          >
            {t.runFake}
          </button>
          {custom && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={async () => {
                await tuningService.apply(null, new Date());
                await refresh();
              }}
            >
              {t.reset}
            </button>
          )}
        </div>
        <p className="text-xs text-muted">{t.fakeNote}</p>
        {progress !== null && <p className="text-sm">{t.running(progress)}</p>}
      </section>

      {res && (
        <section className="card flex flex-col gap-3" data-testid="tuning-result">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1">{t.model}</th>
                <th>
                  {t.logLoss} ({t.trainCol})
                </th>
                <th>
                  {t.logLoss} ({t.testCol})
                </th>
                <th>
                  {t.rmse} ({t.testCol})
                </th>
                <th>n</th>
              </tr>
            </thead>
            <tbody>
              {res.rows.map((r) => (
                <tr key={r.label} className="border-t border-line">
                  <td className="py-1 font-medium">{vi.tuningRows[r.label] ?? r.label}</td>
                  <td>{fmt(r.train.logLoss)}</td>
                  <td>{fmt(r.test.logLoss)}</td>
                  <td>{fmt(r.test.rmse)}</td>
                  <td>{r.test.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-muted">{t.lower}</p>
          <p className="text-sm">{res.tunedIsBetter ? t.tunedBetter : t.tunedWorse}</p>
          <p className="text-sm">{res.fsrs7IsBetter ? t.f7Better : t.f7Worse}</p>
          <details className="text-xs">
            <summary className="cursor-pointer">{t.weights}</summary>
            <code className="break-all">{tuned?.weights.join(', ')}</code>
          </details>
          {!res.fake && res.tunedIsBetter && tuned && (
            <button
              type="button"
              className="btn btn-primary self-start"
              onClick={async () => {
                await tuningService.apply(tuned.weights, new Date());
                setMsg(t.applied);
                await refresh();
              }}
            >
              {t.apply}
            </button>
          )}
          {msg && <p className="text-sm">{msg}</p>}
        </section>
      )}
    </div>
  );
}
