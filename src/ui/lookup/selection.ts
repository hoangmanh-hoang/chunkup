// Lấy phần bôi đen + câu chứa nó từ trang (dùng chung cho content script và trình xem PDF).
import { isLookupable, type LookupRequest, sentenceAround } from '../../core/lookup';

const BLOCK = 'p,li,td,th,dd,dt,h1,h2,h3,h4,h5,h6,blockquote,figcaption,pre,caption,summary,label,article,section,div';
const MAX_BLOCK = 20_000;

export interface Anchor {
  x: number;
  y: number;
  /** Đáy và đỉnh của vùng bôi đen (toạ độ trang) — bong bóng đặt dưới, thiếu chỗ thì đặt trên */
  top: number;
  bottom: number;
}

/**
 * Câu chứa phần bôi đen.
 * Khối mặc định là khối văn bản gần nhất (p, li…). Trình xem PDF truyền vào lớp chữ của trang PDF,
 * vì ở đó mỗi dòng là một span rời, câu trải qua nhiều span.
 */
export function selectionContext(
  blockOf: (el: Element) => Element = (el) => el.closest(BLOCK) ?? document.body,
): { req: LookupRequest; anchor: Anchor } | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
  let range = sel.getRangeAt(0);
  if (!isLookupable(range.toString())) return null;
  const elOf = (n: Node) => (n.nodeType === Node.ELEMENT_NODE ? (n as Element) : n.parentElement);
  // Nhấp ba lần chọn cả đoạn thì vùng chọn kéo tới đầu khối KẾ TIẾP → tổ tiên chung là cả trang,
  // "câu" thành mớ chữ mục lục. Phần thò sang khối sau chỉ là khoảng trắng thì cắt về khối đầu.
  const startEl = elOf(range.startContainer);
  const startBlock = startEl ? blockOf(startEl) : null;
  if (startBlock && !startBlock.contains(range.endContainer)) {
    const cut = range.cloneRange();
    cut.setEnd(startBlock, startBlock.childNodes.length);
    if (cut.toString().trim() === range.toString().trim()) range = cut;
  }
  const raw = range.toString();
  const el = elOf(range.commonAncestorContainer);
  if (!el || el.closest('input,textarea,[contenteditable=""],[contenteditable="true"]')) return null;
  const block = blockOf(el);
  const pre = document.createRange();
  pre.selectNodeContents(block);
  pre.setEnd(range.startContainer, range.startOffset);
  let start = pre.toString().length;
  let text = block.textContent ?? '';
  // Khối quá lớn (cả trang trong một div): chỉ giữ cửa sổ quanh phần bôi đen
  if (text.length > MAX_BLOCK) {
    const from = Math.max(0, start - 2000);
    text = text.slice(from, start + raw.length + 2000);
    start -= from;
  }
  const req = sentenceAround(text, start, start + raw.length);
  const r = range.getBoundingClientRect();
  return {
    req,
    anchor: {
      x: r.left + window.scrollX,
      y: r.bottom + window.scrollY,
      top: r.top + window.scrollY,
      bottom: r.bottom + window.scrollY,
    },
  };
}
