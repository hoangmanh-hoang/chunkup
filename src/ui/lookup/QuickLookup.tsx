// Ô "Tra nhanh" trong side panel (docs/05 mục 1): dán chữ từ nơi content script không chạy được
// (PDF của trình duyệt, Google Docs, trang edge://). Dùng lại bong bóng.
import { useEffect, useMemo, useRef, useState } from 'react';
import { isLookupable, type LookupRequest, type LookupResult, sentenceAround } from '../../core/lookup';
import { ask, type LookupReply, type SaveReply } from '../../services/messages';
import { browserTts } from '../../services/tts';
import { currentLang } from '../lang';
import { vi } from '../strings.vi';
import { Bubble } from './Bubble';
import './bubble.css';

/** `initial`: chữ được chia sẻ sang (bản web, Android) — điền sẵn và tra luôn */
export function QuickLookup({ initial = '' }: { initial?: string }) {
  const [text, setText] = useState(initial);
  const [req, setReq] = useState<LookupRequest | null>(null);
  const [result, setResult] = useState<LookupResult | undefined>();
  const [error, setError] = useState<string | undefined>();
  const box = useRef<HTMLTextAreaElement>(null);
  const tts = useMemo(() => {
    try {
      return browserTts();
    } catch {
      return null;
    }
  }, []);

  async function run(value = text) {
    const el = box.current;
    if (!el || !isLookupable(value)) return;
    // Có bôi đen trong ô thì tra phần đó trong câu; không thì tra cả ô
    const [a, b] = el.selectionStart !== el.selectionEnd ? [el.selectionStart, el.selectionEnd] : [0, value.length];
    const r = sentenceAround(value, a, b);
    setReq(r);
    setResult(undefined);
    setError(undefined);
    const reply: LookupReply = await ask({ type: 'LOOKUP', req: { ...r, lang: currentLang() } });
    if (reply.ok) setResult(reply.value);
    else setError(reply.error);
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: chỉ tra tự động một lần khi mở bằng chữ được chia sẻ
  useEffect(() => {
    if (initial) void run(initial);
  }, []);

  return (
    <section className="card">
      <h2 className="mb-1 font-semibold">{vi.lookup.quickTitle}</h2>
      <p className="mb-2 text-xs text-muted">{vi.lookup.quickHint}</p>
      <textarea
        ref={box}
        className="w-full rounded-2xl border-2 border-line px-3 py-2 text-sm outline-none focus:border-sky"
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            run();
          }
        }}
        data-testid="quick-input"
      />
      <button
        type="button"
        className="btn btn-primary mt-2"
        onClick={() => run()}
        disabled={!isLookupable(text)}
        data-testid="quick-run"
      >
        {vi.lookup.quickButton}
      </button>
      {req && (
        <div className="mt-3">
          <Bubble
            key={`${req.text}|${req.sentence}`}
            req={req}
            {...(result ? { result } : {})}
            {...(error ? { error } : {})}
            page={{ url: '', title: vi.lookup.quickTitle }}
            save={(input): Promise<SaveReply> => ask({ type: 'SAVE_NOTE', input })}
            speak={(t, mode) => tts?.speak(t, { ...(result?.voice ?? { name: '' }), mode }).catch(() => {})}
            openNotebook={() => ask({ type: 'OPEN_APP', hash: '#/notebook' })}
          />
        </div>
      )}
    </section>
  );
}
