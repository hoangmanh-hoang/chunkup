import { useEffect, useMemo, useRef, useState } from 'react';
import { splitChunks } from '../../../src/core/text/chunks';
import type { VoiceSettings } from '../../../src/core/types';
import { libraryRepo, settingsRepo } from '../../../src/data/repositories';
import { browserTts, withChunkCommas } from '../../../src/services/tts';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.labVoice;

interface Run {
  id: number;
  mode: VoiceSettings['mode'];
  sentence: string;
  ms: number;
}

/** Trang Lab: cùng một câu, đọc "Nối âm bản xứ" và "Đọc chậm" (A/B), ghi thời lượng mỗi lần (docs/06 mục 7) */
export function LabVoice() {
  const tts = useMemo(() => browserTts(), []);
  const [voice, setVoice] = useState<VoiceSettings | null>(null);
  const [sentences, setSentences] = useState<string[]>([]);
  const [pick, setPick] = useState(0);
  const [runs, setRuns] = useState<Run[]>([]);
  const [playing, setPlaying] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    settingsRepo.get().then((s) => setVoice(s.voice));
    libraryRepo
      .list()
      .then((lib) =>
        setSentences(lib.flatMap((c) => c.examples.map((e) => e.chunked ?? e.en)).filter((s) => s.includes('|'))),
      );
    return () => tts.stop();
  }, [tts]);

  const sentence = sentences[pick] ?? '';

  async function play(mode: VoiceSettings['mode']) {
    if (!voice) return;
    abort.current?.abort();
    const ac = new AbortController();
    abort.current = ac;
    setPlaying(mode);
    const t0 = performance.now();
    await tts.speak(sentence, { ...voice, mode }, ac.signal);
    if (!ac.signal.aborted) setRuns((r) => [{ id: t0, mode, sentence, ms: performance.now() - t0 }, ...r].slice(0, 20));
    if (abort.current === ac) setPlaying(null);
  }

  async function ab() {
    await play('linked');
    await new Promise((r) => setTimeout(r, 700));
    await play('slow');
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-6 py-8">
      <a href="#/" className="text-sm text-muted hover:text-ink">
        {vi.labData.back}
      </a>
      <h1 className="text-2xl font-bold">🎧 {t.title}</h1>
      <p className="text-muted">{t.intro}</p>

      <section className="card flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted">{t.pick}</span>
          <select
            className="rounded-xl border border-line px-3 py-2 text-base"
            value={pick}
            onChange={(e) => setPick(Number(e.target.value))}
          >
            {sentences.map((s, i) => (
              <option key={s} value={i}>
                {splitChunks(s).join(' ')}
              </option>
            ))}
          </select>
        </label>
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          <div className="rounded-2xl bg-cream p-3">
            <div className="mb-1 font-semibold">A · {vi.settingsVoice.mode.linked.name}</div>
            <div data-testid="text-linked">{splitChunks(sentence).join(' ')}</div>
          </div>
          <div className="rounded-2xl bg-cream p-3">
            <div className="mb-1 font-semibold">B · {vi.settingsVoice.mode.slow.name}</div>
            <div data-testid="text-slow">{withChunkCommas(splitChunks(sentence))}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void play('linked')}
            aria-pressed={playing === 'linked'}
          >
            ▶ A
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void play('slow')}
            aria-pressed={playing === 'slow'}
          >
            ▶ B
          </button>
          <button type="button" className="btn btn-primary" onClick={() => void ab()}>
            🆚 {t.ab}
          </button>
        </div>
      </section>

      <section className="card flex flex-col gap-2">
        <h2 className="font-semibold">{t.log}</h2>
        {runs.length === 0 ? (
          <p className="text-sm text-muted">{t.empty}</p>
        ) : (
          <table className="w-full text-sm tabular-nums" data-testid="runs">
            <thead className="text-muted">
              <tr>
                <th className="px-2 text-left font-medium">{t.colMode}</th>
                <th className="px-2 text-left font-medium">{t.colSentence}</th>
                <th className="px-2 text-right font-medium">{t.colTime}</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="px-2">{r.mode === 'linked' ? 'A' : 'B'}</td>
                  <td className="px-2">{splitChunks(r.sentence).join(' ')}</td>
                  <td className="px-2 text-right">{(r.ms / 1000).toFixed(2)} s</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="text-xs text-muted">{t.note}</p>
      </section>
    </div>
  );
}
