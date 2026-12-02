import { useMemo, useState } from 'react';
import { sentenceMatches } from '../../../src/core/chunks/match';
import { tokenF1 } from '../../../src/core/grading';
import { contrastDrill, type LeechDiagnosis } from '../../../src/core/scheduler/leech';
import { locateChunk, type StudyContent, variationsToShow } from '../../../src/core/session/prompt';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.cure;

/** Chép lại câu: coi là đạt khi giống câu mẫu ≥ 90% (cho phép thiếu dấu câu, viết hoa) */
const COPY_OK = 0.9;

/**
 * Chữa cụm cứng đầu: MỘT việc theo đúng nguyên nhân, khoảng 1–3 phút (báo cáo nghiên cứu 2026-12-02, đề xuất #6).
 * Không ghi điểm FSRS: lịch ôn đã được xử lý ở lượt vừa rồi, đây chỉ là học bổ sung.
 */
export function CurePanel({
  diagnosis,
  content,
  other,
  speak,
  onFlag,
  onDone,
}: {
  diagnosis: LeechDiagnosis;
  content: StudyContent;
  other?: StudyContent;
  speak: (text: string) => Promise<void>;
  onFlag: () => Promise<void>;
  onDone: () => void;
}) {
  const [input, setInput] = useState('');
  const [checked, setChecked] = useState<null | boolean>(null);
  const [picks, setPicks] = useState<(string | null)[]>([null, null]);
  const [flagged, setFlagged] = useState(false);
  const ex = content.examples[0];
  const drill = useMemo(
    () =>
      other
        ? contrastDrill(
            { key: 'a', chunk: content.chunk, examples: content.examples },
            { key: 'b', chunk: other.chunk, examples: other.examples },
          )
        : [],
    [content, other],
  );
  const cause = diagnosis.cause === 'confusion' && drill.length < 2 ? 'form' : diagnosis.cause;

  let canFinish = true;
  let body: React.ReactNode = null;

  if (cause === 'meaning') {
    body = (
      <>
        <p className="text-lg">
          <strong>{content.chunk}</strong> = {content.meaningVi}
        </p>
        {content.examples.slice(0, 3).map((e) => (
          <div key={e.en} className="rounded-2xl bg-cream p-3">
            <button
              type="button"
              className="mr-2"
              onClick={() => void speak(e.chunked ?? e.en)}
              aria-label={vi.review.listen}
            >
              🔊
            </button>
            {e.en}
            <div className="text-sm text-muted">{e.vi}</div>
          </div>
        ))}
      </>
    );
  }

  if (cause === 'form' && ex) {
    const loc = locateChunk(ex.en, content);
    canFinish = checked === true;
    body = (
      <>
        <p className="text-lg">
          {loc ? (
            <>
              {ex.en.slice(0, loc.whole.start)}
              <mark className="rounded-md bg-primary/15 px-1 font-semibold">
                {ex.en.slice(loc.whole.start, loc.whole.end)}
              </mark>
              {ex.en.slice(loc.whole.end)}
            </>
          ) : (
            ex.en
          )}{' '}
          <button type="button" onClick={() => void speak(ex.chunked ?? ex.en)} aria-label={vi.review.listen}>
            🔊
          </button>
        </p>
        <p className="text-sm text-muted">{t.formTask}</p>
        <input
          className="rounded-2xl border-2 border-line px-4 py-3 text-lg focus:border-primary focus:outline-none"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setChecked(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.stopPropagation();
              setChecked(tokenF1(input, ex.en) >= COPY_OK);
            }
          }}
          spellCheck={false}
          data-testid="cure-input"
        />
        {checked === false && <p className="text-sm text-coral">{t.copyAgain}</p>}
        {checked === true && <p className="text-sm text-primary-dark">{t.copyOk}</p>}
      </>
    );
  }

  if (cause === 'confusion' && other) {
    canFinish = picks.every((p) => p !== null);
    body = (
      <>
        <div className="grid gap-2 sm:grid-cols-2">
          {[content, other].map((c) => (
            <div key={c.chunk} className="rounded-2xl bg-cream p-3">
              <strong>{c.chunk}</strong>
              <div className="text-sm">{c.meaningVi}</div>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted">{t.confusionTask}</p>
        {drill.map((d, i) => (
          <div key={d.sentence} className="flex flex-col gap-2">
            <p>{d.sentence}</p>
            <div className="flex flex-wrap gap-2">
              {d.options.map((o) => {
                const chosen = picks[i] === o;
                const tone =
                  picks[i] === null
                    ? 'btn-ghost'
                    : o === d.answer
                      ? 'btn-primary'
                      : chosen
                        ? 'bg-coral/15'
                        : 'btn-ghost opacity-60';
                return (
                  <button
                    key={o}
                    type="button"
                    className={`btn !px-3 !py-1.5 text-sm ${tone}`}
                    disabled={picks[i] !== null}
                    onClick={() => setPicks((p) => p.map((x, k) => (k === i ? o : x)))}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </>
    );
  }

  if (cause === 'usage') {
    canFinish = checked !== null;
    body = (
      <>
        {content.pattern && (
          <p>
            {vi.review.frame}: <code className="rounded bg-gray-100 px-2 py-0.5">{content.pattern}</code>
          </p>
        )}
        <ul className="list-disc pl-5">
          {[...content.examples.slice(0, 2).map((e) => e.en), ...variationsToShow(content, 1).map((v) => v.en)].map(
            (s) => (
              <li key={s}>
                <button type="button" className="mr-1" onClick={() => void speak(s)} aria-label={vi.review.listen}>
                  🔊
                </button>
                {s}
              </li>
            ),
          )}
        </ul>
        <p className="text-sm text-muted">{t.usageTask}</p>
        <textarea
          rows={2}
          className="rounded-2xl border-2 border-line px-4 py-3 text-lg focus:border-primary focus:outline-none"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setChecked(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              setChecked(sentenceMatches(input, content.match));
            }
          }}
          spellCheck={false}
          data-testid="cure-input"
        />
        {checked === true && <p className="text-sm text-primary-dark">{t.frameOk}</p>}
        {checked === false && <p className="text-sm text-sun">{t.frameMissing}</p>}
      </>
    );
  }

  return (
    <section className="card flex flex-col gap-4 border-2 border-sun/40" data-testid="cure">
      <div className="flex items-center gap-2">
        <span className="chip !bg-amber-50 !text-sun">🩹 {t.badge}</span>
        <span className="text-sm text-muted">{t.time}</span>
      </div>
      <h2 className="text-lg font-semibold">{t.cause[cause]}</h2>
      {body}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-ghost !px-3 !py-1.5 text-sm"
          disabled={flagged}
          onClick={() => void onFlag().then(() => setFlagged(true))}
        >
          {flagged ? t.flagged : t.flag}
        </button>
        <button
          type="button"
          className="btn btn-primary ml-auto"
          disabled={!canFinish}
          onClick={onDone}
          data-testid="cure-done"
        >
          {t.done}
        </button>
      </div>
    </section>
  );
}
