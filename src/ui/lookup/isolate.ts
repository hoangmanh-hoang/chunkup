// Cô lập sự kiện của nút "C" và bong bóng khỏi trang web.
//
// Vì sao: web app như Mochi gắn listener ở document (pha capture) rồi gọi stopPropagation cho
// mousedown/mouseup/click. Sự kiện đi window → document → … → host Shadow DOM → nút, nên bị chặn ở
// document thì không bao giờ tới nút của ta: nút "C" hiện ra nhưng bấm không ăn, bong bóng cũng vậy.
//
// Cách làm: nghe ở window pha capture (chạy TRƯỚC mọi listener của document), nếu sự kiện nhắm vào
// giao diện của ta thì chặn không cho trang thấy, rồi phát lại một bản sao `composed: false` ngay tại
// phần tử đích. Sự kiện không composed chỉ đi trong cây shadow (không lên host, document, window),
// nên trang không chặn được và React (nghe ở container trong shadow) vẫn nhận đủ.
// Hành động mặc định của sự kiện thật (focus ô nhập, gõ chữ, cuộn) vẫn diễn ra vì ta không huỷ nó.

const MOUSE = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu'] as const;
const KEYS = ['keydown', 'keyup', 'keypress'] as const;

function cloneEvent(e: Event): Event {
  const base = { bubbles: true, cancelable: true, composed: false };
  if (e instanceof KeyboardEvent)
    return new KeyboardEvent(e.type, {
      ...base,
      key: e.key,
      code: e.code,
      location: e.location,
      repeat: e.repeat,
      ctrlKey: e.ctrlKey,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
      metaKey: e.metaKey,
    });
  const m = e as MouseEvent;
  const init: MouseEventInit = {
    ...base,
    clientX: m.clientX,
    clientY: m.clientY,
    screenX: m.screenX,
    screenY: m.screenY,
    button: m.button,
    buttons: m.buttons,
    detail: m.detail,
    ctrlKey: m.ctrlKey,
    shiftKey: m.shiftKey,
    altKey: m.altKey,
    metaKey: m.metaKey,
  };
  if (typeof PointerEvent !== 'undefined' && e instanceof PointerEvent)
    return new PointerEvent(e.type, {
      ...init,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      isPrimary: e.isPrimary,
    });
  return new MouseEvent(e.type, init);
}

/**
 * Bắt đầu cô lập; trả hàm gỡ. `getHost` trả phần tử chủ của Shadow DOM (shadowRoot chế độ open),
 * hoặc null khi chưa tạo — nhờ vậy có thể đăng ký thật sớm (document_start), trước script của trang.
 */
export function isolateFromPage(getHost: () => HTMLElement | null, win: Window = window): () => void {
  const clones = new WeakSet<Event>();
  const onEvent = (e: Event) => {
    if (clones.has(e)) return;
    const host = getHost();
    if (!host) return;
    const path = e.composedPath();
    const i = path.indexOf(host);
    // Đích phải nằm TRONG shadow (đứng trước host trong path); chính host thì bỏ qua
    if (i <= 0) return;
    const target = path[0];
    if (!(target instanceof Node)) return;
    e.stopPropagation(); // trang không thấy cú bấm/phím trong bong bóng
    const copy = cloneEvent(e);
    clones.add(copy);
    target.dispatchEvent(copy);
    // React gọi preventDefault trên bản sao (vd. nút "C" giữ vùng bôi đen) → áp lên sự kiện thật
    if (copy.defaultPrevented) e.preventDefault();
  };
  const types = [...MOUSE, ...KEYS];
  for (const t of types) win.addEventListener(t, onEvent, true);
  return () => {
    for (const t of types) win.removeEventListener(t, onEvent, true);
  };
}
