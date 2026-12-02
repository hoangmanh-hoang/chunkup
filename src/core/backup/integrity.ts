// Kiểm tra toàn vẹn dữ liệu học (docs/08 GĐ 6). Hàm thuần: nhận các bảng, trả danh sách vấn đề.
import type { CardRow, Note, ReviewLogRow } from '../types';

export type IssueKind =
  /** Thẻ trỏ tới note không tồn tại */
  | 'orphan-card'
  /** dueAt chép ra ngoài lệch với mem.dueAt, hoặc ngày không hợp lệ */
  | 'bad-due'
  /** Log trỏ tới thẻ không tồn tại */
  | 'orphan-log'
  /** Log ghi noteId/facet khác với thẻ nó trỏ tới */
  | 'log-mismatch'
  /** Một note có 2 thẻ còn sống cùng kỹ năng */
  | 'duplicate-facet'
  /** Note còn sống nhưng mọi thẻ đã xoá (không bao giờ được ôn) */
  | 'note-without-card';

export interface Issue {
  kind: IssueKind;
  id: string;
  detail: string;
}

const validDate = (d: unknown): d is Date => d instanceof Date && !Number.isNaN(d.getTime());

export function checkIntegrity(t: {
  notes: readonly Note[];
  cards: readonly CardRow[];
  reviewLogs: readonly ReviewLogRow[];
}): Issue[] {
  const issues: Issue[] = [];
  const noteIds = new Set(t.notes.map((n) => n.id));
  const cards = new Map(t.cards.map((c) => [c.id, c]));

  const liveFacets = new Map<string, number>();
  for (const c of t.cards) {
    if (!noteIds.has(c.noteId))
      issues.push({ kind: 'orphan-card', id: c.id, detail: `note ${c.noteId} không tồn tại` });
    if (!validDate(c.mem.dueAt) || c.dueAt !== c.mem.dueAt.toISOString()) {
      issues.push({ kind: 'bad-due', id: c.id, detail: `dueAt "${c.dueAt}" không khớp mem.dueAt` });
    }
    if (!c.deletedAt) {
      const k = `${c.noteId}|${c.facet}`;
      liveFacets.set(k, (liveFacets.get(k) ?? 0) + 1);
    }
  }
  for (const [k, n] of liveFacets) {
    if (n > 1) issues.push({ kind: 'duplicate-facet', id: k, detail: `${n} thẻ còn sống cùng kỹ năng` });
  }

  for (const l of t.reviewLogs) {
    const c = cards.get(l.cardId);
    if (!c) issues.push({ kind: 'orphan-log', id: l.id, detail: `thẻ ${l.cardId} không tồn tại` });
    else if (c.noteId !== l.noteId || c.facet !== l.facet) {
      issues.push({
        kind: 'log-mismatch',
        id: l.id,
        detail: `log ghi ${l.noteId}/${l.facet}, thẻ là ${c.noteId}/${c.facet}`,
      });
    }
  }

  const noteHasLiveCard = new Set(t.cards.filter((c) => !c.deletedAt).map((c) => c.noteId));
  for (const n of t.notes) {
    if (!n.deletedAt && !noteHasLiveCard.has(n.id)) {
      issues.push({ kind: 'note-without-card', id: n.id, detail: `note "${n.chunk}" không còn thẻ nào` });
    }
  }
  return issues;
}
