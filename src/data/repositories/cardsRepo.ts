import { cardRowSchema } from '../../core/schemas';
import type { CardRow, Facet, FsrsCard } from '../../core/types';
import type { ChunkUpDB } from '../db';

/** Dựng hàng thẻ từ card của ts-fsrs; id và dueAt luôn lấy từ mem để không lệch */
export function newCardRow(noteId: string, facet: Facet, mem: FsrsCard, now: Date): CardRow {
  const at = now.toISOString();
  return {
    id: mem.cardId,
    noteId,
    facet,
    mem,
    dueAt: mem.dueAt.toISOString(),
    retired: false,
    createdAt: at,
    updatedAt: at,
  };
}

const alive = (c: CardRow) => !c.deletedAt;

export const makeCardsRepo = (db: ChunkUpDB) => ({
  async get(id: string): Promise<CardRow | undefined> {
    const card = await db.cards.get(id);
    return card?.deletedAt ? undefined : card;
  },
  listByNote: (noteId: string): Promise<CardRow[]> => db.cards.where('noteId').equals(noteId).filter(alive).toArray(),

  /** Thẻ đến hạn tính tới hết thời điểm `until`, sớm nhất trước; bỏ thẻ nghỉ và thẻ đã xoá */
  listDue: (until: Date): Promise<CardRow[]> =>
    db.cards
      .where('dueAt')
      .belowOrEqual(until.toISOString())
      .filter((c) => alive(c) && !c.retired)
      .sortBy('dueAt'),

  /** Mở khoá kỹ năng mới. Mỗi note chỉ có một thẻ sống cho mỗi kỹ năng. */
  async add(noteId: string, facet: Facet, mem: FsrsCard, now: Date): Promise<CardRow> {
    const row = cardRowSchema.parse(newCardRow(noteId, facet, mem, now));
    await db.transaction('rw', db.notes, db.cards, async () => {
      const note = await db.notes.get(noteId);
      if (!note || note.deletedAt) throw new Error(`Không có note ${noteId}`);
      const dup = await db.cards.where('[noteId+facet]').equals([noteId, facet]).filter(alive).first();
      if (dup) throw new Error(`Note ${noteId} đã có thẻ ${facet}`);
      await db.cards.add(row);
    });
    return row;
  },

  async setRetired(id: string, retired: boolean, now: Date): Promise<void> {
    const changed = await db.cards.update(id, { retired, updatedAt: now.toISOString() });
    if (!changed) throw new Error(`Không có thẻ ${id}`);
  },
});
