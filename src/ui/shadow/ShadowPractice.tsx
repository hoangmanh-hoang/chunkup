// Module nhại theo (docs/05 mục 6): vòng 1 từng cụm → vòng 2 cả câu; ghi âm + nhận dạng, so từng từ,
// điểm %, nghe đối chiếu Mẫu/Bạn, dạng sóng. Lưu điểm câu (cả câu) — không đổi lịch ôn FSRS.
import { useEffect, useMemo, useRef, useState } from 'react';
import { browser } from 'wxt/browser';
import { align, MAX_TRIES, type Op, PASS_SCORE, practiceSteps, score } from '../../core/shadow';
import type { VoiceSettings } from '../../core/types';
import type { ShadowRow } from '../../data/db';
import { settingsRepo } from '../../data/repositories';
import { shadowService } from '../../data/sessionService';
import { canRecognize, MicError, peaksOf, type RecordingSession, startRecording } from '../../services/recorder';
import { browserTts } from '../../services/tts';
import { vi } from '../strings.vi';
import { AlignView } from './AlignView';
import { Waveform } from './Waveform';

const t = vi.shadow;

interface Result {
  ops: Op[];
  score: number;
  transcript: string;
  blob: Blob | null;
  peaks: number[];
  error?: string;
}

export function ShadowPractice({ chunked }: { chunked: string }) {
  const steps = useMemo(() => practiceSteps(chunked), [chunked]);
  const tts = useMemo(() => {
    try {
      return browserTts();
    } catch {
      return null;
    }
  }, []);
  const [voice, setVoice] = useState<VoiceSettings>({ name: '', mode: 'slow' });
  const [step, setStep] = useState(0);
  const [tries, setTries] = useState<number[][]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [live, setLive] = useState('');
  const [rec, setRec] = useState<RecordingSession | null>(null);
  const [micDenied, setMicDenied] = useState(false);
  const [stored, setStored] = useState<ShadowRow | undefined>();
  const [msg, setMsg] = useState('');
  const audioUrl = useRef<string | null>(null);

  const cur = steps[step] ?? steps[0];
  const whole = steps.at(-1)?.text ?? '';

  useEffect(() => {
    settingsRepo.get().then((s) => setVoice(s.voice));
    shadowService.get(whole).then(setStored);
    setStep(0);
    setTries([]);
    setResult(null);
    return () => tts?.stop();
  }, [whole, tts]);

  const speakModel = () =>
    cur
      ? (tts?.speak(cur.text, { ...voice, mode: cur.whole ? voice.mode : 'slow' }) ?? Promise.resolve())
      : Promise.resolve();

  const playMine = () =>
    new Promise<void>((resolve) => {
      if (!result?.blob) return resolve();
      if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
      audioUrl.current = URL.createObjectURL(result.blob);
      const a = new Audio(audioUrl.current);
      a.onended = () => resolve();
      a.onerror = () => resolve();
      a.play().catch(() => resolve());
    });

  async function begin() {
    setMsg('');
    setLive('');
    setResult(null);
    tts?.stop();
    try {
      setRec(await startRecording(setLive));
      setMicDenied(false);
    } catch (e) {
      if (e instanceof MicError) setMicDenied(true);
      else setMsg(String(e));
    }
  }

  async function end() {
    if (!rec || !cur) return;
    const r = await rec.stop();
    setRec(null);
    const ops = align(cur.text, r.transcript);
    const sc = score(ops);
    const peaks = r.blob ? await peaksOf(r.blob).catch(() => []) : [];
    setResult({
      ops,
      score: sc,
      transcript: r.transcript,
      blob: r.blob,
      peaks,
      ...(r.error ? { error: r.error } : {}),
    });
    setTries((all) => {
      const next = [...all];
      next[step] = [...(next[step] ?? []), sc];
      return next;
    });
    if (cur.whole && r.transcript) {
      const { row } = await shadowService.saveAttempt(
        { sentence: whole, score: sc, transcript: r.transcript, audio: r.blob },
        new Date(),
      );
      setStored(row);
      setMsg(t.saved);
    }
  }

  const myTries = tries[step] ?? [];
  const ok = myTries.slice(0, MAX_TRIES).some((s) => s >= PASS_SCORE);

  if (!canRecognize()) return <p className="text-sm text-coral">{t.noRecognition}</p>;

  return (
    <div className="flex flex-col gap-3" data-testid="shadow-practice">
      <div className="flex flex-wrap gap-1">
        {steps.map((s, i) => (
          <button
            type="button"
            // biome-ignore lint/suspicious/noArrayIndexKey: các bước cố định theo câu, cụm có thể trùng chữ
            key={`${i}-${s.text}`}
            className={`chip ${i === step ? '!bg-sky !text-white' : ''}`}
            onClick={() => {
              setStep(i);
              setResult(null);
            }}
          >
            {s.whole ? t.whole : t.step(i + 1, steps.length - 1)}
            {(tries[i] ?? []).some((x) => x >= PASS_SCORE) ? ' ✓' : ''}
          </button>
        ))}
      </div>
      <p className="text-lg font-semibold" data-testid="shadow-target">
        {cur?.text}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-ghost" onClick={() => void speakModel()} disabled={!!rec}>
          {t.listen}
        </button>
        {rec ? (
          <button type="button" className="btn btn-primary" onClick={end} data-testid="shadow-stop">
            {t.stop}
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={begin} data-testid="shadow-rec">
            {t.speak}
          </button>
        )}
      </div>
      {rec && <p className="text-sm text-muted">{live || t.listening}</p>}
      {micDenied && (
        <p className="text-sm text-coral">
          {t.micDenied}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => browser.tabs.create({ url: browser.runtime.getURL('/mic-setup.html') })}
          >
            {t.openMicSetup}
          </button>
        </p>
      )}
      {result && (
        <div className="flex flex-col gap-2 rounded-2xl border-2 border-line p-3">
          <div className="flex items-baseline gap-3">
            <span
              className={`text-3xl font-bold ${result.score >= PASS_SCORE ? 'text-primary' : 'text-sun'}`}
              data-testid="shadow-score"
            >
              {t.score(result.score)}
            </span>
            <span className="text-sm text-muted">{t.tries(Math.min(myTries.length, MAX_TRIES))}</span>
            <span className="text-sm font-semibold">{ok ? t.passed : myTries.length >= MAX_TRIES ? '' : t.notYet}</span>
          </div>
          <AlignView ops={result.ops} />
          <p className="text-xs text-muted">{t.legend}</p>
          <p className="text-sm">
            {t.heard} <i>{result.transcript || '—'}</i>
          </p>
          {result.error && <p className="text-sm text-coral">{result.error}</p>}
          {result.peaks.length > 0 && <Waveform peaks={result.peaks} />}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => void speakModel()}>
              {t.model}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => void playMine()} disabled={!result.blob}>
              {t.you}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={!result.blob}
              onClick={async () => {
                await speakModel();
                await playMine();
              }}
            >
              {t.both}
            </button>
            {step < steps.length - 1 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setStep(step + 1);
                  setResult(null);
                }}
              >
                {t.next}
              </button>
            )}
          </div>
        </div>
      )}
      {stored && (
        <p className="text-xs text-muted" data-testid="shadow-best">
          {t.best(stored.bestScore, stored.attempts)}
        </p>
      )}
      {msg && <p className="text-xs text-muted">{msg}</p>}
    </div>
  );
}
