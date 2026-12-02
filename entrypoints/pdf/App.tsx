import '../../src/ui/lookup/bubble.css';
import { GlobalWorkerOptions, getDocument, type PDFDocumentProxy, TextLayer } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { LookupRequest, LookupResult } from '../../src/core/lookup';
import { ask, type LookupReply, type SaveReply } from '../../src/services/messages';
import { browserTts } from '../../src/services/tts';
import { currentLang } from '../../src/ui/lang';
import { Bubble } from '../../src/ui/lookup/Bubble';
import { type Anchor, selectionContext } from '../../src/ui/lookup/selection';
import { vi } from '../../src/ui/strings.vi';

// Trình xem PDF riêng của extension (docs/08 GĐ 11e): trình xem PDF của Edge không cho bắt vùng bôi đen,
// nên tự vẽ trang bằng PDF.js + lớp chữ trong suốt, rồi dùng lại bong bóng tra từ.
GlobalWorkerOptions.workerSrc = workerUrl;
const t = vi.pdf;
const SCALE = 1.5;

/** PDF.js đặt mỗi dòng/đoạn chữ thành một span rời; chèn khoảng trắng giữa các span để từ cuối dòng không dính từ đầu dòng sau */
function addSpaces(layer: HTMLElement) {
  const spans = [...layer.querySelectorAll('span')].filter((s) => s.childElementCount === 0);
  for (const s of spans) {
    const txt = s.textContent ?? '';
    if (txt && !/\s$/.test(txt)) s.after(document.createTextNode(' '));
  }
}

async function renderPage(doc: PDFDocumentProxy, n: number, host: HTMLElement) {
  const page = await doc.getPage(n);
  const viewport = page.getViewport({ scale: SCALE });
  const ratio = window.devicePixelRatio || 1;
  const box = document.createElement('div');
  box.className = 'pdf-page';
  box.dataset.page = String(n);
  box.style.width = `${viewport.width}px`;
  box.style.height = `${viewport.height}px`;
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width * ratio);
  canvas.height = Math.floor(viewport.height * ratio);
  canvas.style.width = `${viewport.width}px`;
  canvas.style.height = `${viewport.height}px`;
  const layer = document.createElement('div');
  layer.className = 'textLayer';
  layer.style.setProperty('--total-scale-factor', String(SCALE));
  box.append(canvas, layer);
  host.append(box);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  await page.render({
    canvas,
    canvasContext: ctx,
    viewport,
    ...(ratio !== 1 ? { transform: [ratio, 0, 0, ratio, 0, 0] } : {}),
  }).promise;
  await new TextLayer({ textContentSource: page.streamTextContent(), container: layer, viewport }).render();
  addSpaces(layer);
}

interface Open {
  req: LookupRequest;
  anchor: Anchor;
  page: number;
  result?: LookupResult;
  error?: string;
}

export function App() {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [name, setName] = useState('');
  const [source, setSource] = useState('');
  const [err, setErr] = useState('');
  const [progress, setProgress] = useState('');
  const [open, setOpen] = useState<Open | null>(null);
  const pages = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  const tts = useRef<ReturnType<typeof browserTts> | null>(null);

  const load = useCallback(async (data: ArrayBuffer, fileName: string, src: string) => {
    setErr('');
    setOpen(null);
    try {
      const d = await getDocument({ data }).promise;
      setDoc(d);
      setName(fileName);
      setSource(src);
      document.title = `${fileName} — ChunkUp`;
    } catch (e) {
      setErr(t.badFile(String(e)));
    }
  }, []);

  // Mở theo ?url=… (PDF trên web cho phép tải chéo nguồn) — không thì chọn file trong máy
  useEffect(() => {
    const url = new URLSearchParams(location.search).get('url');
    if (!url) return;
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.arrayBuffer();
      })
      .then((b) => load(b, decodeURIComponent(url.split('/').pop() || 'document.pdf'), url))
      .catch(() => setErr(t.urlFailed));
  }, [load]);

  useEffect(() => {
    const host = pages.current;
    if (!doc || !host) return;
    host.replaceChildren();
    let alive = true;
    (async () => {
      for (let i = 1; i <= doc.numPages && alive; i++) {
        setProgress(t.rendering(i, doc.numPages));
        await renderPage(doc, i, host);
      }
      if (alive) setProgress(t.pages(doc.numPages));
    })().catch((e) => setErr(String(e)));
    return () => {
      alive = false;
    };
  }, [doc]);

  const lookup = useCallback(async () => {
    const ctx = selectionContext((el) => el.closest('.textLayer') ?? document.body);
    if (!ctx) return;
    const pageEl = window.getSelection()?.anchorNode?.parentElement?.closest('.pdf-page') as HTMLElement | null;
    const id = ++seq.current;
    const base = { ...ctx, page: Number(pageEl?.dataset.page ?? 0) };
    setOpen(base);
    const r: LookupReply = await ask({ type: 'LOOKUP', req: { ...ctx.req, lang: currentLang() } });
    if (id === seq.current) setOpen(r.ok ? { ...base, result: r.value } : { ...base, error: r.error });
  }, []);

  useEffect(() => {
    const up = (e: MouseEvent) => {
      if ((e.target as Element).closest?.('.cu-bubble')) return;
      setTimeout(lookup, 0);
    };
    const down = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.('.cu-bubble')) {
        seq.current++;
        setOpen(null);
      }
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
    };
    document.addEventListener('mouseup', up);
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mouseup', up);
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [lookup]);

  const pickFile = (f: File | undefined) => {
    // File trong máy không có link mở lại được: ghi "pdf:<tên file>" để sổ tay hiện tên file làm nguồn
    if (f) f.arrayBuffer().then((b) => load(b, f.name, `pdf:${f.name}`));
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: kéo thả file là cách phụ; nút "Mở file PDF…" vẫn dùng được bằng bàn phím
    <div
      className="min-h-screen bg-gray-100"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        pickFile(e.dataTransfer.files[0]);
      }}
    >
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-line bg-white px-4 py-2">
        <strong>📄 {t.title}</strong>
        <label className="btn btn-ghost cursor-pointer">
          {t.pick}
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0])}
            data-testid="pdf-file"
          />
        </label>
        <span className="truncate text-sm font-semibold">{name}</span>
        <span className="text-sm text-muted" data-testid="pdf-progress">
          {progress}
        </span>
      </header>
      {!doc && !err && <p className="mx-auto max-w-xl p-8 text-center text-muted">{t.intro}</p>}
      {err && <p className="mx-auto max-w-xl p-8 text-center text-coral">{err}</p>}
      <div ref={pages} className="py-6" data-testid="pdf-pages" />
      {open && (
        <div
          style={{
            position: 'absolute',
            left: Math.max(8, Math.min(open.anchor.x, window.scrollX + document.documentElement.clientWidth - 392)),
            top: open.anchor.bottom + 8,
            zIndex: 50,
          }}
        >
          <Bubble
            key={`${open.req.text}|${open.req.sentence}`}
            req={open.req}
            {...(open.result ? { result: open.result } : {})}
            {...(open.error ? { error: open.error } : {})}
            page={{
              url: source,
              title: `${name}${open.page ? ` · ${t.pageN(open.page)}` : ''}`,
            }}
            onClose={() => setOpen(null)}
            save={(input): Promise<SaveReply> => ask({ type: 'SAVE_NOTE', input })}
            speak={(text, mode) => {
              tts.current ??= browserTts();
              tts.current.speak(text, { ...(open.result?.voice ?? { name: '' }), mode }).catch(() => {});
            }}
            openNotebook={() => ask({ type: 'OPEN_APP', hash: '#/notebook' })}
          />
        </div>
      )}
    </div>
  );
}
