import '../src/ui/lookup/bubble.css';
import type React from 'react';
import { useEffect, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { browser } from 'wxt/browser';
import type { ContentScriptContext } from 'wxt/utils/content-script-context';
import { createShadowRootUi, type ShadowRootContentScriptUi } from 'wxt/utils/content-script-ui/shadow-root';
import { defineContentScript } from 'wxt/utils/define-content-script';
import type { LookupRequest, LookupResult } from '../src/core/lookup';
import { DEFAULT_PREFS, type LookupPrefs, PREFS_KEY } from '../src/services/lookup';
import { ask, type LookupReply, type SaveReply, type ToContent } from '../src/services/messages';
import { browserTts } from '../src/services/tts';
import { currentLang, initLangAsync, LANG_KEY } from '../src/ui/lang';
import { Bubble } from '../src/ui/lookup/Bubble';
import { isolateFromPage } from '../src/ui/lookup/isolate';
import { type Anchor, selectionContext } from '../src/ui/lookup/selection';
import { vi } from '../src/ui/strings.vi';

// Tra từ kiểu DDict trên mọi trang (docs/05): bôi đen → nút tròn ChunkUp; nhấp đúp hoặc Alt+Q → bong bóng.
// Chỉ đọc phần bôi đen và câu chứa nó. Giao diện nằm trong Shadow DOM để không vỡ CSS trang.

type View =
  | { kind: 'none' }
  | { kind: 'launcher'; x: number; y: number }
  | { kind: 'bubble'; req: LookupRequest; anchor: Anchor; result?: LookupResult; error?: string };

let setView: (v: View) => void = () => {};
// z-index đặt thẳng lên nút/bong bóng, KHÔNG dựa vào host: CSS reset của WXT `:host{all:initial !important}`
// thắng cả style inline của host (quy tắc !important trong shadow thắng bên ngoài), nên host không có
// position/z-index. Trang có lớp phủ z-index cao (màn học của Mochi) sẽ che mất bong bóng.
const TOP = 2147483647;
const tts = (() => {
  try {
    return browserTts();
  } catch {
    return null;
  }
})();

function Overlay({ onLaunch }: { onLaunch: () => void }) {
  const [view, set] = useState<View>({ kind: 'none' });
  // Độ dời do người dùng kéo bong bóng; tra chữ khác thì về chỗ mặc định
  const [off, setOff] = useState({ x: 0, y: 0 });
  const req = view.kind === 'bubble' ? view.req : null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: chỉ đặt lại khi đổi chữ tra
  useEffect(() => setOff({ x: 0, y: 0 }), [req]);
  useEffect(() => {
    setView = set;
    return () => {
      setView = () => {};
    };
  }, []);

  // Kéo bằng dòng tiêu đề. Nghe pointermove/up ở window pha capture: chạy trước listener của trang,
  // trang chặn sự kiện (Mochi) cũng không làm đứt cú kéo
  const startDrag = (e: { clientX: number; clientY: number }) => {
    const sx = e.clientX;
    const sy = e.clientY;
    const base = off;
    const move = (m: PointerEvent) => setOff({ x: base.x + m.clientX - sx, y: base.y + m.clientY - sy });
    const up = () => {
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
    };
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
  };

  if (view.kind === 'none') return null;
  if (view.kind === 'launcher')
    return (
      <button
        type="button"
        className="cu-launcher"
        style={{ position: 'absolute', left: view.x, top: view.y, zIndex: TOP }}
        title={vi.lookup.launcher}
        // mousedown giữ nguyên vùng bôi đen của trang
        onMouseDown={(e) => e.preventDefault()}
        onClick={onLaunch}
        data-testid="cu-launcher"
      >
        C
      </button>
    );

  // Đặt dưới vùng bôi đen; thiếu chỗ thì đặt bên nhiều chỗ hơn và giới hạn chiều cao
  // (trong iframe nhỏ bong bóng không thể tràn ra ngoài khung); không tràn mép phải
  const W = 380;
  const vw = document.documentElement.clientWidth;
  const left = Math.max(window.scrollX + 8, Math.min(view.anchor.x, window.scrollX + vw - W - 8)) + off.x;
  const spaceBelow = window.innerHeight - (view.anchor.bottom - window.scrollY) - 16;
  const spaceAbove = view.anchor.top - window.scrollY - 16;
  const below = spaceBelow >= 360 || spaceBelow >= spaceAbove;
  const maxH = `${Math.max(120, Math.min(below ? spaceBelow : spaceAbove, window.innerHeight * 0.7))}px`;
  const style = below
    ? { position: 'absolute' as const, zIndex: TOP, left, top: view.anchor.bottom + 8 + off.y, '--cu-max': maxH }
    : {
        position: 'absolute' as const,
        zIndex: TOP,
        left,
        top: view.anchor.top - 8 + off.y,
        transform: 'translateY(-100%)',
        '--cu-max': maxH,
      };
  return (
    <div style={style as React.CSSProperties}>
      <Bubble
        key={`${view.req.text}|${view.req.sentence}`}
        req={view.req}
        {...(view.result ? { result: view.result } : {})}
        {...(view.error ? { error: view.error } : {})}
        page={{ url: location.href, title: document.title }}
        onClose={() => set({ kind: 'none' })}
        save={(input): Promise<SaveReply> => ask({ type: 'SAVE_NOTE', input })}
        speak={(text, mode) => {
          const voice = view.result?.voice ?? { name: '', mode };
          tts?.speak(text, { ...voice, mode }).catch(() => {});
        }}
        openNotebook={() => ask({ type: 'OPEN_APP', hash: '#/notebook' })}
        shadow={() => ask({ type: 'SHADOW', sentence: view.req.sentence })}
        onDragStart={startDrag}
      />
    </div>
  );
}

async function mountUi(ctx: ContentScriptContext, onLaunch: () => void) {
  // Ngôn ngữ giao diện nằm ở storage.local (localStorage ở đây là của trang web); đổi ở app thì bong bóng đổi theo
  await initLangAsync();
  browser.storage.onChanged.addListener((ch, area) => {
    if (area === 'local' && LANG_KEY in ch) void initLangAsync();
  });
  const ui: ShadowRootContentScriptUi<Root> = await createShadowRootUi(ctx, {
    name: 'chunkup-lookup',
    position: 'inline',
    anchor: 'html',
    append: 'last',
    mode: 'open', // isolateFromPage cần thấy phần tử đích trong composedPath()
    onMount(container, _shadow, host) {
      host.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;z-index:2147483647;';
      const root = createRoot(container);
      root.render(<Overlay onLaunch={onLaunch} />);
      return root;
    },
    onRemove(root) {
      root?.unmount();
    },
  });
  ui.mount();
  return ui;
}

/** Vị trí nút "C": trên đầu vùng bôi đen; sát mép trên trang thì đặt xuống dưới */
function launcherPos(a: Anchor): { x: number; y: number } {
  const above = a.top - 34;
  return { x: Math.max(window.scrollX + 4, a.x - 4), y: above > window.scrollY + 2 ? above : a.bottom + 6 };
}

export default defineContentScript({
  matches: ['<all_urls>'],
  allFrames: true,
  // Chạy từ document_start để listener ở window của ta đăng ký TRƯỚC script của trang: trang gọi
  // stopImmediatePropagation ở window (pha capture) thì listener đăng ký sau không bao giờ chạy
  runAt: 'document_start',
  cssInjectionMode: 'ui',
  async main(ctx) {
    let prefs: LookupPrefs = { ...DEFAULT_PREFS };
    const loadPrefs = async () => {
      const v = (await browser.storage.local.get(PREFS_KEY))[PREFS_KEY] as Partial<LookupPrefs> | undefined;
      prefs = { ...DEFAULT_PREFS, ...v };
    };
    // Không await ở đây: mọi listener bên dưới phải đăng ký ngay, trước script của trang
    loadPrefs().catch(() => {});
    browser.storage.onChanged.addListener((changes) => {
      if (changes[PREFS_KEY]) loadPrefs().catch(() => {});
    });

    let ui: ShadowRootContentScriptUi<Root> | null = null;
    let pending: Promise<ShadowRootContentScriptUi<Root>> | null = null;
    // Chỉ tạo Shadow DOM khi dùng lần đầu: trang không bôi đen gì thì không bị chèn gì
    const ensureUi = async () => {
      if (ui) return ui;
      pending ??= mountUi(ctx, () => openBubble());
      ui = await pending;
      return ui;
    };
    let seq = 0;
    // Chuột/phím trong bong bóng: trang không thấy (khỏi kích hoạt phím tắt của GitHub, YouTube…)
    // và trang chặn sự kiện (Mochi) cũng không làm nút của ta "chết"
    isolateFromPage(() => ui?.shadowHost ?? null);

    async function openBubble(ctxSel = selectionContext()) {
      if (!ctxSel) return;
      await ensureUi();
      const id = ++seq;
      const base = { kind: 'bubble' as const, req: ctxSel.req, anchor: ctxSel.anchor };
      setView(base); // hiện khung ngay, điền dần khi có kết quả
      const r: LookupReply = await ask({ type: 'LOOKUP', req: { ...ctxSel.req, lang: currentLang() } });
      if (id !== seq) return; // đã tra chữ khác
      setView(r.ok ? { ...base, result: r.value } : { ...base, error: r.error });
    }

    const close = () => {
      seq++;
      setView({ kind: 'none' });
    };

    // Nghe ở window (pha capture) — sớm nhất có thể: web app như Mochi chặn sự kiện chuột ở tầng
    // document/body nên trước đây nút "C" không hiện dù DDict vẫn hiện
    // Trang gọi preventDefault ở pointerdown thì trình duyệt KHÔNG phát mouseup: khi đó dùng pointerup
    // (đợi một nhịp, mouseup tới thì mouseup lo — nó có số lần nhấp `detail`)
    let pendingPointer: ReturnType<typeof setTimeout> | undefined;
    window.addEventListener(
      'pointerup',
      (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        clearTimeout(pendingPointer);
        pendingPointer = setTimeout(() => onMouseUp({ button: 0, detail: 1, path: e.composedPath() }), 80);
      },
      true,
    );
    const onMouseUp = (e: { button: number; detail: number; path: EventTarget[] }) => {
      if (e.button !== 0 || (ui && e.path.includes(ui.shadowHost))) return;
      // Đợi trình duyệt cập nhật vùng chọn sau cú nhấp
      setTimeout(() => {
        const sel = selectionContext();
        if (!sel) return;
        if (e.detail === 2 && prefs.dblClick) openBubble(sel);
        // detail 0 (sự kiện do trang tự phát), 1 (kéo chọn), ≥3 (nhấp ba lần chọn cả đoạn) → hiện nút
        else if (e.detail !== 2)
          // Đặt nút ở TRÊN, đầu vùng bôi đen — không phải cạnh con trỏ: extension tra từ khác (DDict…)
          // hay hiện icon ngay cạnh con trỏ và che mất nút của ChunkUp
          ensureUi().then(() => setView({ kind: 'launcher', ...launcherPos(sel.anchor) }));
      }, 0);
    };
    window.addEventListener(
      'mouseup',
      (e) => {
        clearTimeout(pendingPointer);
        onMouseUp({ button: e.button, detail: e.detail, path: e.composedPath() });
      },
      true,
    );
    window.addEventListener(
      'mousedown',
      (e) => {
        // Sự kiện từ trong bong bóng đã bị chặn ở Shadow DOM; tới đây là bấm ra ngoài
        if (ui && e.composedPath().includes(ui.shadowHost)) return;
        close();
      },
      true,
    );
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') close();
      },
      true,
    );

    browser.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
      const msg = message as ToContent | undefined;
      if (msg?.type === 'LOOKUP_SELECTION') {
        // Phím tắt gửi tới mọi khung; khung không có vùng chọn thì bỏ qua
        openBubble();
      } else if (msg?.type === 'GET_SELECTION') {
        const s = selectionContext();
        if (s) sendResponse({ sentence: s.req.sentence });
        else return undefined;
      }
      return undefined;
    });
  },
});
