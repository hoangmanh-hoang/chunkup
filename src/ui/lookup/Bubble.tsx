// Bong bóng tra từ (docs/05 mục 2). Dùng chung cho content script (trong Shadow DOM) và ô Tra nhanh
// của side panel. Style riêng ở bubble.css, đơn vị px — không dùng Tailwind vì rem đổi theo trang web.
import { type PointerEvent as ReactPointerEvent, useEffect, useMemo, useState } from 'react';
import type { LookupRequest, LookupResult } from '../../core/lookup';
import type { SaveFromWeb } from '../../data/lookup';
import { ask, type LookupReply, type SaveReply } from '../../services/messages';
import { isEnglish } from '../lang';
import { vi } from '../strings.vi';

const t = vi.lookup;
const keyOf = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

export interface BubbleProps {
  req: LookupRequest;
  /** undefined = đang tra */
  result?: LookupResult;
  error?: string;
  page: { url: string; title: string };
  onClose?: () => void;
  save: (input: SaveFromWeb) => Promise<SaveReply>;
  speak: (text: string, mode: 'slow' | 'linked') => void;
  openNotebook: () => void;
  /** Mở side panel nhại theo câu này (không có trong chính side panel) */
  shadow?: () => void;
  /** Có thì kéo được bong bóng bằng dòng tiêu đề (content script); nhận cú nhấn chuột bắt đầu kéo */
  onDragStart?: (e: ReactPointerEvent) => void;
}

export function Bubble({
  req,
  result: given,
  error,
  page,
  onClose,
  save,
  speak,
  openNotebook,
  shadow,
  onDragStart,
}: BubbleProps) {
  // Kết quả tra lại ngay trong bong bóng (sau khi bật dịch miễn phí) thay cho kết quả được truyền vào
  const [fresh, setFresh] = useState<LookupResult | undefined>();
  const [enabling, setEnabling] = useState(false);
  const result = fresh ?? given;
  const [pick, setPick] = useState(0);
  const [chunk, setChunk] = useState(req.text);
  const [meaning, setMeaning] = useState('');
  const [saved, setSaved] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  // Chế độ English: không hiện bản dịch tiếng Việt nào; nghĩa = định nghĩa tiếng Anh
  const en = isEnglish();
  const libMeaning = (l?: LookupResult['library']) => (l ? (en ? (l.meaningEn ?? '') : l.meaningVi) : '');
  const translations = en ? [] : (result?.meaningVi ?? []);
  const sentenceTr = en ? '' : (result?.sentenceVi ?? '');
  const fallbackMeaning = (r: LookupResult) => (en ? (r.senses[0]?.defEn ?? '') : (r.meaningVi[0] ?? ''));

  const suggestions = result?.suggestions ?? [];
  const current = suggestions[pick];

  // Có kết quả thì điền sẵn cụm gợi ý đầu tiên + nghĩa (thư viện trước, rồi bản dịch)
  // biome-ignore lint/correctness/useExhaustiveDependencies: chỉ điền lại khi có kết quả mới
  useEffect(() => {
    if (!result) return;
    const first = result.suggestions[0];
    setPick(0);
    setChunk(first?.chunk ?? result.text);
    setMeaning(first?.libraryId && result.library ? libMeaning(result.library) : fallbackMeaning(result));
  }, [result]);

  const choose = (i: number) => {
    const s = suggestions[i];
    if (!s) return;
    setPick(i);
    setChunk(s.chunk);
    if (s.libraryId && result?.library?.id === s.libraryId) setMeaning(libMeaning(result.library));
    else if (!s.libraryId && result?.library && meaning === libMeaning(result.library))
      setMeaning(fallbackMeaning(result));
  };

  const isSaved = (c: string) => saved.includes(keyOf(c)) || (result?.savedChunks ?? []).includes(keyOf(c));

  async function doSave(which: 'chunk' | 'sentence') {
    const c = which === 'chunk' ? chunk.trim() : req.sentence;
    if (!c) return;
    setBusy(true);
    setMsg('');
    const r = await save({
      chunk: c,
      ...(en
        ? { meaningVi: '', meaningEn: which === 'chunk' ? meaning.trim() : '' }
        : { meaningVi: which === 'chunk' ? meaning.trim() : sentenceTr }),
      sentence: req.sentence,
      url: page.url,
      title: page.title,
      ...(which === 'chunk' && current?.libraryId && keyOf(current.chunk) === keyOf(c)
        ? { libraryId: current.libraryId }
        : {}),
    });
    setBusy(false);
    if (r.ok) setSaved((s) => [...s, keyOf(c)]);
    else setMsg(t.error(r.error));
  }

  // Câu có phần bôi đen in đậm
  const sentence = useMemo(() => {
    const { sentence: s, selStart: a, selEnd: b } = req;
    if (a < 0 || b > s.length || a >= b) return <>{s}</>;
    return (
      <>
        {s.slice(0, a)}
        <b>{s.slice(a, b)}</b>
        {s.slice(b)}
      </>
    );
  }, [req]);

  // Bôi đen gần hết câu thì không hiện lại "Trong câu" (chỉ lặp chữ, bong bóng dài vô ích)
  const single = keyOf(req.text) === keyOf(req.sentence) || keyOf(req.text).length >= keyOf(req.sentence).length * 0.8;

  return (
    <div className="cu-bubble" role="dialog" aria-label="ChunkUp" data-testid="cu-bubble">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: tay nắm kéo chỉ dành cho chuột; dời bong bóng không cần bàn phím */}
      <div
        className={`cu-head${onDragStart ? ' cu-drag' : ''}`}
        title={onDragStart ? t.drag : undefined}
        // Nhấn vào nút trong dòng tiêu đề thì không kéo; mousedown bị chặn để khỏi bôi đen chữ khi kéo
        onMouseDown={(e) => {
          if (onDragStart && !(e.target as Element).closest('button')) e.preventDefault();
        }}
        onPointerDown={(e) => {
          if (onDragStart && e.button === 0 && !(e.target as Element).closest('button')) onDragStart(e);
        }}
        data-testid="cu-head"
      >
        <span className={`cu-word${req.text.length > 40 ? ' cu-long' : ''}`} title={req.text}>
          {req.text}
        </span>
        {result?.ipa && <span className="cu-ipa">{result.ipa}</span>}
        {/* Bôi cả câu thì mục "Trong câu" bị ẩn → đặt đủ hai tốc độ ngay ở đây */}
        {single ? (
          <>
            <button
              type="button"
              className="cu-icon"
              title={t.listenSlowly}
              onClick={() => speak(req.text, 'slow')}
              data-testid="cu-listen-slow"
            >
              🐢
            </button>
            <button
              type="button"
              className="cu-icon"
              title={t.listenNormal}
              onClick={() => speak(req.text, 'linked')}
              data-testid="cu-listen-normal"
            >
              🔊
            </button>
          </>
        ) : (
          <button type="button" className="cu-icon" title={t.listenSlowly} onClick={() => speak(req.text, 'slow')}>
            🔊
          </button>
        )}
        <span className="cu-grow" />
        {onClose && (
          <button type="button" className="cu-icon" title={t.close} onClick={onClose} data-testid="cu-close">
            ✕
          </button>
        )}
      </div>

      {!result && !error && <div className="cu-muted">{t.loading}</div>}
      {error && <div className="cu-error">{t.error(error)}</div>}

      {result && (
        <>
          <div className="cu-section" data-testid="cu-meaning">
            {translations.length > 0 && <div className="cu-vi">{translations.join(', ')}</div>}
            {result.senses.map((s) => (
              <div key={`${s.pos}-${s.defEn}`} className="cu-def">
                {s.pos && <i>({s.pos}) </i>}
                {s.defEn}
              </div>
            ))}
            {!en && translations.length === 0 && result.translatorOff && (
              <button
                type="button"
                className="cu-btn cu-primary"
                disabled={enabling}
                data-testid="cu-enable-free"
                onClick={async () => {
                  setEnabling(true);
                  await ask({ type: 'SET_TRANSLATOR', translator: 'free' });
                  const r: LookupReply = await ask({ type: 'LOOKUP', req: { ...req, lang: 'vi' } });
                  if (r.ok) setFresh(r.value);
                  setEnabling(false);
                }}
              >
                {enabling ? t.loading : t.enableFree}
              </button>
            )}
            {translations.length === 0 && result.senses.length === 0 && !result.library && !result.translatorOff && (
              <div className="cu-muted">{single ? t.noTranslation : t.noDefinition}</div>
            )}
          </div>

          {!single && (
            <div className="cu-section">
              <div className="cu-label">{t.inSentence}</div>
              <div className="cu-sentence">
                “{sentence}”
                <button
                  type="button"
                  className="cu-icon"
                  title={t.listenSentence}
                  onClick={() => speak(req.sentence, 'linked')}
                >
                  🔊
                </button>
              </div>
              {sentenceTr && <div className="cu-vi-sm">→ {sentenceTr}</div>}
            </div>
          )}

          <div className="cu-section">
            <div className="cu-label">💡 {t.suggest}</div>
            <div className="cu-chips" data-testid="cu-suggestions">
              {suggestions.map((s, i) => (
                <button
                  type="button"
                  key={s.chunk}
                  className={`cu-chip${i === pick ? ' cu-on' : ''}`}
                  onClick={() => choose(i)}
                >
                  {s.chunk}
                  {s.libraryId && <span className="cu-tag">{vi.notebook.fromLibrary}</span>}
                </button>
              ))}
            </div>
            {current?.libraryId && result.library?.id === current.libraryId && (
              <div className="cu-muted">
                {t.pattern(result.library.pattern)} ({t.inLibrary(result.library.level)})
              </div>
            )}
            <label className="cu-field">
              <span>{t.chunk}</span>
              <input value={chunk} onChange={(e) => setChunk(e.target.value)} data-testid="cu-chunk" />
            </label>
            <label className="cu-field">
              <span>{t.meaning}</span>
              <input value={meaning} onChange={(e) => setMeaning(e.target.value)} data-testid="cu-meaning-input" />
            </label>
          </div>

          {result.errors.length > 0 && <div className="cu-muted">{t.sourceError(result.errors.join(', '))}</div>}
          {msg && <div className="cu-error">{msg}</div>}

          <div className="cu-actions">
            {isSaved(chunk) ? (
              <button type="button" className="cu-btn cu-done" onClick={openNotebook} data-testid="cu-saved">
                {t.saved}
              </button>
            ) : (
              <button
                type="button"
                className="cu-btn cu-primary"
                disabled={busy || !chunk.trim()}
                onClick={() => doSave('chunk')}
                data-testid="cu-save"
              >
                {busy ? t.saving : t.saveChunk}
              </button>
            )}
            {!single && (
              <button
                type="button"
                className="cu-btn"
                disabled={busy || isSaved(req.sentence)}
                onClick={() => doSave('sentence')}
                data-testid="cu-save-sentence"
              >
                {isSaved(req.sentence) ? '✓' : t.saveSentence}
              </button>
            )}
            {shadow && (
              <button type="button" className="cu-btn" onClick={shadow} data-testid="cu-shadow">
                {t.shadow}
              </button>
            )}
            <span className="cu-grow" />
            <span className="cu-time" data-testid="cu-time">
              {result.fromCache ? t.cached(result.ms) : t.timing(result.ms)}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
