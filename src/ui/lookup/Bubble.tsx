// Bong bóng tra từ (docs/05 mục 2). Dùng chung cho content script (trong Shadow DOM) và ô Tra nhanh
// của side panel. Style riêng ở bubble.css, đơn vị px — không dùng Tailwind vì rem đổi theo trang web.
import { useEffect, useMemo, useState } from 'react';
import type { LookupRequest, LookupResult } from '../../core/lookup';
import type { SaveFromWeb } from '../../data/lookup';
import type { SaveReply } from '../../services/messages';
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
}

export function Bubble({ req, result, error, page, onClose, save, speak, openNotebook, shadow }: BubbleProps) {
  const [pick, setPick] = useState(0);
  const [chunk, setChunk] = useState(req.text);
  const [meaning, setMeaning] = useState('');
  const [saved, setSaved] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const suggestions = result?.suggestions ?? [];
  const current = suggestions[pick];

  // Có kết quả thì điền sẵn cụm gợi ý đầu tiên + nghĩa (thư viện trước, rồi bản dịch)
  useEffect(() => {
    if (!result) return;
    const first = result.suggestions[0];
    setPick(0);
    setChunk(first?.chunk ?? result.text);
    setMeaning(first?.libraryId && result.library ? result.library.meaningVi : (result.meaningVi[0] ?? ''));
  }, [result]);

  const choose = (i: number) => {
    const s = suggestions[i];
    if (!s) return;
    setPick(i);
    setChunk(s.chunk);
    if (s.libraryId && result?.library?.id === s.libraryId) setMeaning(result.library.meaningVi);
    else if (!s.libraryId && result?.library && meaning === result.library.meaningVi)
      setMeaning(result.meaningVi[0] ?? '');
  };

  const isSaved = (c: string) => saved.includes(keyOf(c)) || (result?.savedChunks ?? []).includes(keyOf(c));

  async function doSave(which: 'chunk' | 'sentence') {
    const c = which === 'chunk' ? chunk.trim() : req.sentence;
    if (!c) return;
    setBusy(true);
    setMsg('');
    const r = await save({
      chunk: c,
      meaningVi: which === 'chunk' ? meaning.trim() : (result?.sentenceVi ?? ''),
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

  const single = keyOf(req.text) === keyOf(req.sentence);

  return (
    <div className="cu-bubble" role="dialog" aria-label="ChunkUp" data-testid="cu-bubble">
      <div className="cu-head">
        <span className="cu-word">{req.text.length > 60 ? `${req.text.slice(0, 60)}…` : req.text}</span>
        {result?.ipa && <span className="cu-ipa">{result.ipa}</span>}
        <button type="button" className="cu-icon" title={t.listen} onClick={() => speak(req.text, 'slow')}>
          🔊
        </button>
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
            {result.meaningVi.length > 0 && <div className="cu-vi">{result.meaningVi.join(', ')}</div>}
            {result.senses.map((s) => (
              <div key={`${s.pos}-${s.defEn}`} className="cu-def">
                {s.pos && <i>({s.pos}) </i>}
                {s.defEn}
              </div>
            ))}
            {result.meaningVi.length === 0 && result.senses.length === 0 && !result.library && (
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
              {result.sentenceVi && <div className="cu-vi-sm">→ {result.sentenceVi}</div>}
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
