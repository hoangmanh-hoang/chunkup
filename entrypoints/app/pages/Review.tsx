import confetti from 'canvas-confetti';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { lengthFactor, ratingFor, type Verdict } from '../../../src/core/grading';
import { type QueueItem, requeueAfterFail } from '../../../src/core/queue';
import type { Rating } from '../../../src/core/scheduler';
import type { LeechDiagnosis } from '../../../src/core/scheduler/leech';
import {
  blankedSentence,
  buildPrompt,
  clozeHint,
  evaluate,
  locateChunk,
  type Prompt,
  type StudyContent,
  variationsToShow,
} from '../../../src/core/session/prompt';
import { failRequeueGap, learningRequeueGap, MAX_FAILS_PER_DAY } from '../../../src/core/session/requeue';
import { LEVEL_ICON, leveledUp, type SessionEvent, summarize } from '../../../src/core/session/summary';
import type { SessionData } from '../../../src/data/session';
import { sessionService } from '../../../src/data/sessionService';
import { browserSounds } from '../../../src/services/sounds';
import { browserTts } from '../../../src/services/tts';
import { vi } from '../../../src/ui/strings.vi';
import { CurePanel } from './CurePanel';

/** Câu dùng để chuẩn hoá thời gian theo độ dài (câu đọc hoặc câu phải viết) */
const promptText = (p: Prompt) => (p.facet === 'produce' ? (p.models[p.exampleIdx] ?? p.vi) : p.sentence);

const t = vi.review;

/** Một lượt trên màn hình: mục trong hàng đợi + câu hỏi đã dựng */
interface Turn {
  item: QueueItem;
  key: string;
  content: StudyContent;
  cardId: string | null;
  prompt: Prompt | null;
  phase: 'intro' | 'ask' | 'feedback';
  startedAt: number;
  hints: number;
  answer: string | number | null;
  verdict: Verdict | null;
  /** Điểm cuối cùng sẽ ghi (sau khi người học có thể sửa) */
  rating: Rating | null;
  auto: boolean;
  isNew: boolean;
  removed: number[];
}

const keyOf = (item: QueueItem) => (item.kind === 'new-library' ? item.libraryId : item.noteId);

/** Câu có cụm được tô đậm */
function Highlighted({ sentence, content }: { sentence: string; content: StudyContent }) {
  const loc = locateChunk(sentence, content);
  if (!loc) return <>{sentence}</>;
  return (
    <>
      {sentence.slice(0, loc.whole.start)}
      <mark className="rounded-md bg-primary/15 px-1 font-semibold text-ink">
        {sentence.slice(loc.whole.start, loc.whole.end)}
      </mark>
      {sentence.slice(loc.whole.end)}
    </>
  );
}

export function Review() {
  const tts = useMemo(() => browserTts(), []);
  const sounds = useMemo(() => browserSounds(), []);
  const [data, setData] = useState<SessionData | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [index, setIndex] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [events, setEvents] = useState<SessionEvent[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  /** Bảng chữa cụm cứng đầu đang mở (chặn chuyển thẻ cho tới khi xong) */
  const [cure, setCure] = useState<{ diagnosis: LeechDiagnosis; content: StudyContent; noteId: string } | null>(null);
  /** Người học có rời tab trong lúc đang trả lời không — nếu có thì không dùng thời gian để chấm */
  const leftTab = useRef(false);
  const lastExample = useRef(new Map<string, number | undefined>());
  const rng = useRef(Math.random);
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const abort = useRef<AbortController | null>(null);

  // ---- âm thanh -----------------------------------------------------------
  const speak = useCallback(
    async (text: string, mode?: 'slow' | 'linked') => {
      if (!data) return;
      abort.current?.abort();
      const ac = new AbortController();
      abort.current = ac;
      sounds.setDucked(true);
      try {
        await tts.speak(text, mode ? { ...data.settings.voice, mode } : data.settings.voice, ac.signal);
      } finally {
        if (abort.current === ac) sounds.setDucked(false);
      }
    },
    [data, tts, sounds],
  );
  useEffect(() => () => tts.stop(), [tts]);

  // ---- nạp phiên ------------------------------------------------------------
  useEffect(() => {
    sessionService.load(new Date()).then(
      (d) => {
        setData(d);
        setQueue(d.queue.items);
        lastExample.current = new Map(d.lastExample);
        sounds.configure(d.settings.sounds);
      },
      (e: unknown) => setError(String(e)),
    );
  }, [sounds]);

  // ---- dựng lượt mới khi chuyển thẻ ----------------------------------------
  const makePrompt = useCallback(
    (item: QueueItem, content: StudyContent, cardId: string) => {
      if (!data) return null;
      return buildPrompt({
        facet: item.facet,
        content,
        lastExampleIdx: lastExample.current.get(cardId),
        distractorPool: data.distractorPool,
        rng: rng.current,
      });
    },
    [data],
  );

  useEffect(() => {
    if (!data) return;
    const item = queue[index];
    if (!item) {
      setTurn(null);
      return;
    }
    const content = data.contents.get(keyOf(item));
    if (!content) {
      setIndex((i) => i + 1); // nội dung đã bị xoá giữa chừng → bỏ qua
      return;
    }
    const isNew = item.kind === 'new-library';
    const cardId = item.kind === 'new-library' ? null : item.cardId;
    setInput('');
    leftTab.current = false;
    setTurn({
      item,
      key: keyOf(item),
      content,
      cardId,
      prompt: cardId ? makePrompt(item, content, cardId) : null,
      phase: isNew ? 'intro' : 'ask',
      startedAt: performance.now(),
      hints: 0,
      answer: null,
      verdict: null,
      rating: null,
      auto: true,
      isNew,
      removed: [],
    });
  }, [data, queue, index, makePrompt]);

  // Thẻ nghe-điền và thẻ giới thiệu tự phát âm thanh
  useEffect(() => {
    if (!turn) return;
    const ex = turn.content.examples[0];
    if (turn.phase === 'intro' && ex) void speak(ex.chunked ?? ex.en);
    if (turn.phase === 'ask' && turn.prompt?.facet === 'cloze' && turn.prompt.listen) {
      void speak(turn.prompt.chunked ?? turn.prompt.sentence);
    }
    if (turn.phase === 'ask') setTimeout(() => inputRef.current?.focus(), 0);
  }, [turn?.phase, turn?.prompt, turn, speak]);

  // ---- hành động ------------------------------------------------------------
  async function startNew() {
    if (!data || !turn || turn.item.kind !== 'new-library') return;
    setBusy(true);
    try {
      const lib = await sessionService.library(turn.item.libraryId);
      if (!lib) throw new Error('Không tìm thấy cụm');
      const { card } = await sessionService.introduce(lib, data.schedulers, new Date());
      data.memOf.set(card.id, card.mem);
      leftTab.current = false;
      // Thẻ giới thiệu đã hiện 2 câu đầu → câu hỏi đầu tiên dùng câu MỚI (docs/03 mục 2.1)
      const shown = Math.min(2, turn.content.examples.length) - 1;
      if (shown >= 0 && turn.content.examples.length > 2) lastExample.current.set(card.id, shown);
      setTurn({
        ...turn,
        cardId: card.id,
        prompt: makePrompt(turn.item, turn.content, card.id),
        phase: 'ask',
        startedAt: performance.now(),
      });
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  function check(answer: string | number) {
    if (!data || !turn?.prompt || turn.phase !== 'ask' || !turn.cardId) return;
    const durationMs = performance.now() - turn.startedAt;
    const verdict = evaluate(turn.prompt, answer);
    const rating =
      verdict === 'uncertain'
        ? null
        : ratingFor({
            verdict,
            facet: turn.prompt.facet,
            hints: turn.hints,
            durationMs,
            medianMs: data.msPerReview[turn.prompt.facet],
            lengthFactor: lengthFactor(promptText(turn.prompt)),
            timeValid: !leftTab.current,
            stability: data.memOf.get(turn.cardId)?.stability ?? 0,
            state: data.memOf.get(turn.cardId)?.state ?? 0,
          });
    if (verdict === 'wrong') sounds.play('wrong');
    else if (rating === 4) sounds.play('easy');
    else if (verdict !== 'uncertain') sounds.play('correct');
    setTurn({ ...turn, phase: 'feedback', answer, verdict, rating, auto: true, startedAt: turn.startedAt });
    durationRef.current = durationMs;
    // Đọc câu đầy đủ sau khi lật thẻ (thẻ produce đọc câu mẫu)
    const ex = turn.content.examples[turn.prompt.exampleIdx];
    if (ex) void speak(ex.chunked ?? ex.en);
  }
  const durationRef = useRef(0);

  function dontKnow() {
    if (!turn?.prompt) return;
    check(turn.prompt.facet === 'recognize' ? -1 : '');
  }

  function hint() {
    if (!turn?.prompt || turn.phase !== 'ask') return;
    const p = turn.prompt;
    if (p.facet === 'recognize') {
      // Bỏ bớt một lựa chọn sai
      const wrong = p.options.map((_, i) => i).filter((i) => i !== p.answerIdx && !turn.removed.includes(i));
      const drop = wrong[0];
      if (drop === undefined) return;
      setTurn({ ...turn, hints: turn.hints + 1, removed: [...turn.removed, drop] });
    } else setTurn({ ...turn, hints: turn.hints + 1 });
  }

  function override(rating: Rating) {
    if (turn?.phase !== 'feedback') return;
    setTurn({ ...turn, rating, auto: false });
  }

  async function next() {
    if (!data || !turn || turn.phase !== 'feedback' || turn.rating === null || !turn.cardId || busy) return;
    setBusy(true);
    tts.stop();
    try {
      const r = await sessionService.commit(
        data.schedulers,
        data.settings,
        {
          cardId: turn.cardId,
          rating: turn.rating,
          auto: turn.auto,
          durationMs: durationRef.current,
          hints: turn.hints,
          answer:
            typeof turn.answer === 'string' ? turn.answer : turn.answer !== null ? String(turn.answer) : undefined,
          correct: turn.verdict !== 'wrong',
          exampleIdx: turn.prompt?.exampleIdx,
          confusion: {
            own: { key: turn.key, patterns: turn.content.match },
            others: [...data.contents].filter(([k]) => k !== turn.key).map(([key, c]) => ({ key, patterns: c.match })),
          },
        },
        new Date(),
      );
      lastExample.current.set(turn.cardId, turn.prompt?.exampleIdx);
      data.memOf.set(turn.cardId, r.card.mem);
      if (r.levelAfter === 'mastered' && r.levelBefore !== 'mastered') sounds.play('mastered');
      else if (leveledUp(r.levelBefore, r.levelAfter)) sounds.play('levelUp');
      setEvents((ev) => [
        ...ev,
        {
          rating: turn.rating ?? 1,
          durationMs: durationRef.current,
          levelBefore: r.levelBefore,
          levelAfter: r.levelAfter,
          chunk: turn.content.chunk,
          isNew: turn.isNew,
        },
      ]);
      // Thẻ sai quay lại sau 3–5 rồi 8–12 thẻ; sai lần 3 trong ngày thì để mai (đề xuất #4).
      // Thẻ đúng nhưng còn bước học sắp đến hạn thì quay lại sau 3–5 thẻ.
      let gap: number | null = null;
      if (turn.rating === 1) {
        const fails = (data.failsToday.get(turn.cardId) ?? 0) + 1;
        data.failsToday.set(turn.cardId, fails);
        gap = failRequeueGap(fails, rng.current);
      } else if (r.card.mem.state !== 2 && r.card.mem.dueAt.getTime() - Date.now() < 30 * 60_000) {
        gap = learningRequeueGap(rng.current);
      }
      // Cụm mới vừa thành note: nội dung đang lưu theo libraryId, phải gắn thêm theo noteId,
      // nếu không lượt quay lại sẽ không tìm thấy nội dung và bị bỏ qua
      data.contents.set(r.card.noteId, turn.content);
      const reviewItem: QueueItem = {
        kind: 'review',
        cardId: turn.cardId,
        noteId: r.card.noteId,
        facet: r.card.facet,
        topics: turn.content.topics,
        r: 0,
      };
      setQueue((q) => {
        const cur = [...q];
        cur[index] = reviewItem;
        return gap === null ? cur : requeueAfterFail(cur, index, gap);
      });
      // Cụm vừa thành cứng đầu: mở bài chữa ngắn trước khi sang thẻ tiếp (đề xuất #6)
      if (r.diagnosis) setCure({ diagnosis: r.diagnosis, content: turn.content, noteId: r.card.noteId });
      else setIndex((i) => i + 1);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  // Rời tab giữa lúc trả lời thì thời gian đo được không phản ánh trí nhớ (đề xuất #3)
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) leftTab.current = true;
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // ---- phím tắt (docs/07 mục 6) --------------------------------------------
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (e.key === 'Escape') {
        window.location.hash = '#/';
        return;
      }
      // Đang ở bảng chữa cụm: phím do bảng tự xử lý
      if (!turn || cure) return;
      const p = turn.prompt;
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (turn.phase === 'intro') void startNew();
        else if (turn.phase === 'ask' && p && p.facet !== 'recognize') check(input);
        else if (turn.phase === 'feedback') void next();
        return;
      }
      // Đang gõ trong ô trả lời: chữ cái là để gõ, nên phím tắt gợi ý/nghe dùng kèm Alt
      const letter = e.key.toLowerCase();
      if (typing && !(e.altKey && ['h', 'r', 's'].includes(letter))) return;
      if (e.altKey) e.preventDefault();
      const n = Number(e.key);
      if (n >= 1 && n <= 4) {
        if (turn.phase === 'ask' && p?.facet === 'recognize' && !turn.removed.includes(n - 1)) check(n - 1);
        else if (turn.phase === 'feedback' && turn.verdict === 'uncertain') override(n as Rating);
        return;
      }
      const ex = p ? turn.content.examples[p.exampleIdx] : turn.content.examples[0];
      const text = ex?.chunked ?? ex?.en ?? '';
      if (e.key === ' ' && turn.phase !== 'ask') {
        e.preventDefault();
        void speak(text);
      } else if (letter === 'r') void speak(text);
      else if (letter === 's') void speak(text, 'slow');
      else if (letter === 'h') hint();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---- kết thúc phiên ------------------------------------------------------
  const done = data !== null && index >= queue.length;
  const summary = useMemo(() => summarize(events), [events]);
  useEffect(() => {
    if (!done || events.length === 0) return;
    sounds.play('sessionDone');
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      void confetti({ particleCount: 120, spread: 75, origin: { y: 0.6 }, disableForReducedMotion: true });
    }
  }, [done, events.length, sounds]);

  // ---- giao diện -----------------------------------------------------------
  if (error) return <Shell>{<p className="text-coral">{vi.labData.error(error)}</p>}</Shell>;
  if (!data) return <Shell>{<p className="text-muted">{t.loading}</p>}</Shell>;
  if (done) {
    if (events.length === 0) return <Shell>{<p className="card text-center text-lg">{t.empty}</p>}</Shell>;
    return (
      <Shell>
        <section className="card flex flex-col items-center gap-4 text-center" data-testid="summary">
          <h1 className="text-2xl font-bold">{t.doneTitle}</h1>
          <p className="text-lg">{t.doneStats(summary.correct, summary.reviews, summary.minutes)}</p>
          <div className="flex gap-3">
            <span className="chip !bg-violet-50 !px-3 !py-1 !text-base !text-grape">⭐ {t.doneXp(summary.xp)}</span>
            {summary.newChunks > 0 && (
              <span className="chip !px-3 !py-1 !text-base">🌱 {t.doneNew(summary.newChunks)}</span>
            )}
          </div>
          {summary.levelUps.length > 0 && (
            <div className="w-full text-left">
              <h2 className="mb-2 font-semibold">{t.doneLevelUps}</h2>
              <ul className="flex flex-col gap-1">
                {summary.levelUps.map((l) => (
                  <li key={`${l.chunk}-${String(l.to)}`}>
                    {LEVEL_ICON[String(l.from)]} → {LEVEL_ICON[String(l.to)]} {l.chunk}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex gap-3">
            <a className="btn btn-ghost" href="#/">
              {t.home}
            </a>
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
              {t.again}
            </button>
          </div>
        </section>
      </Shell>
    );
  }
  if (!turn) return <Shell>{null}</Shell>;

  if (cure) {
    const other = cure.diagnosis.confusedWith ? data.contents.get(cure.diagnosis.confusedWith) : undefined;
    return (
      <Shell>
        <CurePanel
          diagnosis={cure.diagnosis}
          content={cure.content}
          other={other}
          speak={speak}
          onFlag={() => sessionService.flagForFix(cure.noteId)}
          onDone={() => {
            setCure(null);
            setIndex((i) => i + 1);
          }}
        />
      </Shell>
    );
  }

  const p = turn.prompt;
  const total = queue.length;
  // Lần sai thứ 3 hôm nay: báo trước là cụm sẽ để mai (đề xuất #4)
  const failCapped =
    turn.phase === 'feedback' &&
    turn.rating === 1 &&
    turn.cardId !== null &&
    (data.failsToday.get(turn.cardId) ?? 0) + 1 >= MAX_FAILS_PER_DAY;
  return (
    <Shell>
      <header className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${(index / Math.max(1, total)) * 100}%` }}
          />
        </div>
        <span className="text-sm tabular-nums text-muted" data-testid="progress">
          {t.progress(index + 1, total)}
        </span>
        <span className="chip">{turn.isNew && turn.phase === 'intro' ? t.newChunk : t.facet[turn.item.facet]}</span>
      </header>

      {turn.phase === 'intro' && (
        <section className="card flex flex-col gap-3" data-testid="intro">
          <span className="chip self-start !bg-primary/10 !text-primary-dark">🌱 {t.newChunk}</span>
          <h1 className="text-2xl font-bold">{turn.content.chunk}</h1>
          <p className="text-lg">{turn.content.meaningVi}</p>
          {turn.content.pattern && (
            <p className="text-muted">
              {t.frame}: <code className="rounded bg-gray-100 px-2 py-0.5">{turn.content.pattern}</code>
            </p>
          )}
          {turn.content.examples.slice(0, 2).map((ex) => (
            <div key={ex.en} className="rounded-2xl bg-cream p-3">
              <button
                type="button"
                className="mr-2"
                onClick={() => void speak(ex.chunked ?? ex.en)}
                aria-label={t.listen}
              >
                🔊
              </button>
              <Highlighted sentence={ex.en} content={turn.content} />
              <div className="text-sm text-muted">{ex.vi}</div>
            </div>
          ))}
          <button type="button" className="btn btn-primary self-end" onClick={() => void startNew()} disabled={busy}>
            {t.introStart} ⏎
          </button>
        </section>
      )}

      {p && turn.phase !== 'intro' && (
        <section className="card flex flex-col gap-4" data-testid={`card-${p.facet}`}>
          {p.facet === 'recognize' && (
            <>
              <p className="text-sm text-muted">{t.recognizeAsk}</p>
              <p className="text-xl leading-relaxed">
                <Highlighted sentence={p.sentence} content={turn.content} />{' '}
                <button type="button" onClick={() => void speak(p.chunked ?? p.sentence)} aria-label={t.listen}>
                  🔊
                </button>
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {p.options.map((opt, i) => {
                  const chosen = turn.answer === i;
                  const right = i === p.answerIdx;
                  const tone =
                    turn.phase === 'feedback'
                      ? right
                        ? 'border-primary bg-primary/10'
                        : chosen
                          ? 'border-coral bg-coral/10'
                          : 'border-line opacity-60'
                      : 'border-line hover:border-primary';
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={turn.phase !== 'ask' || turn.removed.includes(i)}
                      onClick={() => check(i)}
                      className={`rounded-2xl border-2 px-4 py-3 text-left transition disabled:cursor-default ${tone} ${turn.removed.includes(i) ? 'line-through opacity-40' : ''}`}
                    >
                      <span className="mr-2 text-sm text-muted">{i + 1}</span>
                      {opt}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {p.facet === 'cloze' && (
            <>
              <p className="text-sm text-muted">{p.listen && turn.phase === 'ask' ? t.clozeListen : t.clozeAsk}</p>
              {(!p.listen || turn.phase === 'feedback') && (
                <p className="text-xl leading-relaxed">
                  {turn.phase === 'feedback' ? (
                    <Highlighted sentence={p.sentence} content={turn.content} />
                  ) : (
                    blankedSentence(p.sentence, p.blanks)
                  )}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-ghost !px-3 !py-1.5 text-sm"
                  onClick={() => void speak(p.chunked ?? p.sentence)}
                >
                  🔊 {t.listen}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost !px-3 !py-1.5 text-sm"
                  onClick={() => void speak(p.chunked ?? p.sentence, 'slow')}
                >
                  🐢 {t.listenSlow}
                </button>
              </div>
              <p>
                <span className="text-muted">{t.meaning}:</span> {p.meaningVi}
              </p>
              {turn.hints > 0 && turn.phase === 'ask' && (
                <p className="font-mono text-primary-dark">💡 {clozeHint(p.answer, turn.hints)}</p>
              )}
              <input
                ref={inputRef}
                className="rounded-2xl border-2 border-line px-4 py-3 text-lg focus:border-primary focus:outline-none"
                placeholder={t.placeholderCloze}
                value={input}
                disabled={turn.phase !== 'ask'}
                onChange={(e) => setInput(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                data-testid="answer"
              />
            </>
          )}

          {p.facet === 'produce' && (
            <>
              <p className="text-sm text-muted">{t.produceAsk}</p>
              <p className="text-xl">{p.vi}</p>
              {p.pattern && (
                <p className="text-muted">
                  {t.frame}: <code className="rounded bg-gray-100 px-2 py-0.5">{p.pattern}</code>
                </p>
              )}
              {turn.hints > 0 && turn.phase === 'ask' && <p className="text-primary-dark">💡 {p.chunk}</p>}
              <textarea
                ref={inputRef}
                rows={2}
                className="rounded-2xl border-2 border-line px-4 py-3 text-lg focus:border-primary focus:outline-none"
                placeholder={t.placeholderProduce}
                value={input}
                disabled={turn.phase !== 'ask'}
                onChange={(e) => setInput(e.target.value)}
                spellCheck={false}
                data-testid="answer"
              />
            </>
          )}

          {turn.phase === 'ask' && (
            <div className="flex flex-wrap gap-2">
              {p.facet !== 'recognize' && (
                <button type="button" className="btn btn-primary" onClick={() => check(input)} data-testid="check">
                  {t.check} ⏎
                </button>
              )}
              <button type="button" className="btn btn-ghost" onClick={hint}>
                💡 {t.hint}
              </button>
              <button type="button" className="btn btn-ghost ml-auto" onClick={dontKnow}>
                {t.dontKnow}
              </button>
            </div>
          )}

          {turn.phase === 'feedback' && (
            <Feedback
              turn={turn}
              onOverride={override}
              onNext={() => void next()}
              busy={busy}
              speak={speak}
              failCapped={failCapped}
            />
          )}
        </section>
      )}
      <p className="text-center text-xs text-muted">{t.shortcuts}</p>
    </Shell>
  );
}

function Feedback({
  turn,
  onOverride,
  onNext,
  busy,
  speak,
  failCapped,
}: {
  turn: Turn;
  onOverride: (r: Rating) => void;
  onNext: () => void;
  busy: boolean;
  speak: (text: string) => Promise<void>;
  failCapped: boolean;
}) {
  const p = turn.prompt;
  if (!p) return null;
  const v = turn.verdict ?? 'wrong';
  const ex = turn.content.examples[p.exampleIdx];
  const good = v !== 'wrong' && v !== 'uncertain';
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-4" data-testid="feedback">
      <p className={`text-lg font-semibold ${good ? 'text-primary-dark' : v === 'wrong' ? 'text-coral' : 'text-sun'}`}>
        {t.verdict[v]}
      </p>
      {p.facet === 'cloze' && (
        <p>
          <span className="text-muted">{t.correctAnswer}:</span> <strong>{p.answer}</strong>
          {typeof turn.answer === 'string' && turn.answer && (
            <>
              {' '}
              · <span className="text-muted">{t.yourAnswer}:</span> {turn.answer}
            </>
          )}
        </p>
      )}
      {p.facet === 'produce' && (
        <div>
          <p className="text-sm text-muted">{t.models}</p>
          <ul className="list-disc pl-5">
            {p.models.slice(0, 3).map((m) => (
              <li key={m}>
                <button type="button" onClick={() => void speak(m)} className="mr-1" aria-label={t.listen}>
                  🔊
                </button>
                {m}
              </li>
            ))}
          </ul>
        </div>
      )}
      {p.facet !== 'produce' && ex && <p className="text-muted">{ex.vi}</p>}
      {variationsToShow(turn.content).length > 0 && (
        <div className="rounded-2xl bg-cream p-3 text-sm">
          <p className="mb-1 text-muted">{t.variations}</p>
          {variationsToShow(turn.content).map((x) => (
            <p key={x.en}>
              <span className="chip mr-2">{vi.variationLabel[x.label] ?? x.label}</span>
              <button type="button" className="mr-1" onClick={() => void speak(x.en)} aria-label={t.listen}>
                🔊
              </button>
              {x.en}
            </p>
          ))}
        </div>
      )}
      {failCapped && <p className="text-sm text-sun">🌙 {t.failCap}</p>}

      {v === 'uncertain' ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm">{t.selfRate}</p>
          <div className="flex flex-wrap gap-2">
            {([1, 2, 3, 4] as const).map((r) => (
              <button
                key={r}
                type="button"
                className={`btn ${turn.rating === r ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => onOverride(r)}
              >
                {r} · {t.rateName[r]}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {turn.rating !== null && <span className="text-muted">{t.rating(t.rateName[turn.rating] ?? '')}</span>}
          {v === 'wrong' && turn.auto && (
            <button type="button" className="btn btn-ghost !px-3 !py-1.5" onClick={() => onOverride(3)}>
              {t.actuallyRight}
            </button>
          )}
          {good && turn.auto && (
            <button type="button" className="btn btn-ghost !px-3 !py-1.5" onClick={() => onOverride(1)}>
              {t.guessed}
            </button>
          )}
        </div>
      )}
      <button
        type="button"
        className="btn btn-primary self-end"
        onClick={onNext}
        disabled={busy || turn.rating === null}
        data-testid="next"
      >
        {t.next} ⏎
      </button>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col gap-5 px-6 py-8">
      <a href="#/" className="text-sm text-muted hover:text-ink">
        ✕ {vi.review.exit}
      </a>
      {children}
    </div>
  );
}
