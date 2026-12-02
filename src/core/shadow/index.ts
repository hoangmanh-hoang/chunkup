// Nhại theo (docs/05 mục 6, docs/06 mục 6): so khớp từng từ giữa câu mẫu và câu nhận dạng được,
// chấm điểm %, và chọn bản ghi âm cần xoá khi vượt trần dung lượng. Hàm thuần.

export type OpKind = 'ok' | 'near' | 'sub' | 'miss' | 'extra';
export interface Op {
  kind: OpKind;
  /** Từ trong câu mẫu (không có với 'extra') */
  ref?: string;
  /** Từ bạn nói (không có với 'miss') */
  hyp?: string;
}

/** Chuẩn hoá thành danh sách từ: chữ thường, bỏ dấu câu, giữ ' trong don't, bỏ dấu | chia cụm */
export function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/(^|\s)'+|'+(\s|$)/g, ' ')
    .split(/[\s-]+/)
    .filter(Boolean);
}

function editDistance(a: string, b: string): number {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0] as number;
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = d[j] as number;
      d[j] = Math.min((d[j] as number) + 1, (d[j - 1] as number) + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return d[b.length] as number;
}

/** Gần đúng: lệch đuôi số nhiều/quá khứ hoặc 1 chữ cái ở từ dài (adjustment ~ adjustments) */
export function isNear(ref: string, hyp: string): boolean {
  if (ref === hyp) return false;
  if (Math.min(ref.length, hyp.length) < 5) return false;
  return editDistance(ref, hyp) <= (Math.max(ref.length, hyp.length) >= 8 ? 2 : 1);
}

/**
 * Căn chỉnh theo từ bằng Levenshtein trên token. Thay bằng từ "gần đúng" rẻ hơn thay hẳn,
 * nên "adjustments" nói thành "adjustment" được ghép đúng cặp thay vì thành thiếu + thừa.
 */
export function align(refText: string, hypText: string): Op[] {
  const r = words(refText);
  const h = words(hypText);
  const subCost = (a: string, b: string) => (a === b ? 0 : isNear(a, b) ? 0.5 : 1);
  const D: number[][] = Array.from({ length: r.length + 1 }, (_, i) =>
    Array.from({ length: h.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= r.length; i++)
    for (let j = 1; j <= h.length; j++) {
      const row = D[i] as number[];
      const up = D[i - 1] as number[];
      row[j] = Math.min(
        (up[j] as number) + 1,
        (row[j - 1] as number) + 1,
        (up[j - 1] as number) + subCost(r[i - 1] as string, h[j - 1] as string),
      );
    }
  const ops: Op[] = [];
  let i = r.length;
  let j = h.length;
  while (i > 0 || j > 0) {
    const cur = (D[i] as number[])[j] as number;
    const ri = r[i - 1] as string;
    const hj = h[j - 1] as string;
    if (i > 0 && j > 0 && cur === ((D[i - 1] as number[])[j - 1] as number) + subCost(ri, hj)) {
      ops.push({ kind: ri === hj ? 'ok' : isNear(ri, hj) ? 'near' : 'sub', ref: ri, hyp: hj });
      i--;
      j--;
    } else if (i > 0 && cur === ((D[i - 1] as number[])[j] as number) + 1) {
      ops.push({ kind: 'miss', ref: ri });
      i--;
    } else {
      ops.push({ kind: 'extra', hyp: hj });
      j--;
    }
  }
  return ops.reverse();
}

/** Điểm % theo từ của câu mẫu: đúng = 1, gần đúng = 0,5; từ thừa trừ nhẹ (0,5) để không "nói bừa cho đủ" */
export function score(ops: readonly Op[]): number {
  const refCount = ops.filter((o) => o.kind !== 'extra').length;
  if (refCount === 0) return 0;
  const got =
    ops.filter((o) => o.kind === 'ok').length +
    0.5 * ops.filter((o) => o.kind === 'near').length -
    0.5 * ops.filter((o) => o.kind === 'extra').length;
  return Math.max(0, Math.round((got / refCount) * 100));
}

/** Mục tiêu docs/05: ≥ 80% từ khớp trong 3 lượt */
export const PASS_SCORE = 80;
export const MAX_TRIES = 3;
export const passed = (scores: readonly number[]) => scores.slice(0, MAX_TRIES).some((s) => s >= PASS_SCORE);

/** Các bước luyện: từng cụm (vòng 1) rồi cả câu (vòng 2). Câu không chia cụm thì chỉ có vòng 2. */
export function practiceSteps(chunked: string): { text: string; whole: boolean }[] {
  const parts = chunked
    .split('|')
    .map((p) => p.trim())
    .filter(Boolean);
  const whole = parts.join(' ');
  return [...(parts.length > 1 ? parts.map((text) => ({ text, whole: false })) : []), { text: whole, whole: true }];
}

export const sentenceKey = (s: string) => words(s).join(' ');

// ---- Trần dung lượng bản ghi âm (chốt 2026-12-02: 50 MB, xoá bản cũ nhất trước) ----
export const AUDIO_CAP_BYTES = 50 * 1024 * 1024;
export interface AudioRow {
  id: string;
  audioBytes: number;
  updatedAt: string;
}
/** Id các bản ghi cần bỏ âm thanh (giữ điểm) để tổng ≤ trần; bỏ cũ nhất trước, không đụng `keepId` */
export function pickAudioToDrop(rows: readonly AudioRow[], cap = AUDIO_CAP_BYTES, keepId?: string): string[] {
  let total = rows.reduce((n, r) => n + r.audioBytes, 0);
  const out: string[] = [];
  const oldest = rows
    .filter((r) => r.audioBytes > 0 && r.id !== keepId)
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
  for (const r of oldest) {
    if (total <= cap) break;
    out.push(r.id);
    total -= r.audioBytes;
  }
  return out;
}
