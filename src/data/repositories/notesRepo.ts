import { cardRowSchema, noteSchema } from '../../core/schemas';
import type { CardRow, FsrsCard, Note, NoteStatus } from '../../core/types';
import type { ChunkUpDB } from '../db';
import { newCardRow } from './cardsRepo';

export type NewNote = Omit<Note, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>;
export type NotePatch = Partial<Omit<NewNote, 'origin' | 'libraryId'>>;

export const makeNotesRepo = (db: ChunkUpDB) => {
  /** Sửa note còn sống trong một giao dịch; gọi lồng được vào giao dịch lớn hơn */
  async function mutate(id: string, change: (note: Note) => Note): Promise<Note> {
    return db.transaction('rw', db.notes, async () => {
      const note = await db.notes.get(id);
      if (!note) throw new Error(`Không có note ${id}`);
      const next = noteSchema.parse(change(note));
      await db.notes.put(next);
      return next;
    });
  }

  return {
    /** Tạo note kèm thẻ recognize trong MỘT giao dịch, để không có note mồ côi thẻ */
    async create(input: NewNote, firstCard: FsrsCard, now: Date): Promise<{ note: Note; card: CardRow }> {
      const at = now.toISOString();
      const note = noteSchema.parse({ ...input, id: crypto.randomUUID(), createdAt: at, updatedAt: at });
      const card = cardRowSchema.parse(newCardRow(note.id, 'recognize', firstCard, now));
      await db.transaction('rw', db.notes, db.cards, async () => {
        await db.notes.add(note);
        await db.cards.add(card);
      });
      return { note, card };
    },

    /** Mặc định ẩn note đã xoá mềm */
    async get(id: string): Promise<Note | undefined> {
      const note = await db.notes.get(id);
      return note?.deletedAt ? undefined : note;
    },
    list: (filter: { status?: NoteStatus; origin?: Note['origin'] } = {}): Promise<Note[]> =>
      db.notes
        .filter(
          (n) =>
            !n.deletedAt &&
            (!filter.status || n.status === filter.status) &&
            (!filter.origin || n.origin === filter.origin),
        )
        .toArray(),
    findByLibraryId: (libraryId: string): Promise<Note | undefined> =>
      db.notes
        .where('libraryId')
        .equals(libraryId)
        .filter((n) => !n.deletedAt)
        .first(),

    update: (id: string, patch: NotePatch, now: Date): Promise<Note> =>
      mutate(id, (note) => {
        if (note.deletedAt) throw new Error(`Note ${id} đã xoá`);
        return { ...note, ...patch, updatedAt: now.toISOString() };
      }),

    /** Xoá mềm note và mọi thẻ của nó; log ôn giữ nguyên */
    async softDelete(id: string, now: Date): Promise<void> {
      const at = now.toISOString();
      await db.transaction('rw', db.notes, db.cards, async () => {
        const note = await db.notes.get(id);
        if (!note) throw new Error(`Không có note ${id}`);
        if (note.deletedAt) return;
        await db.notes.put({ ...note, deletedAt: at, updatedAt: at });
        const cards = await db.cards.where('noteId').equals(id).toArray();
        await db.cards.bulkPut(cards.filter((c) => !c.deletedAt).map((c) => ({ ...c, deletedAt: at, updatedAt: at })));
      });
    },

    /** Hoàn tác xoá: chỉ khôi phục các thẻ bị xoá CÙNG LÚC với note */
    async restore(id: string, now: Date): Promise<void> {
      const at = now.toISOString();
      await db.transaction('rw', db.notes, db.cards, async () => {
        const note = await db.notes.get(id);
        if (!note?.deletedAt) return;
        const { deletedAt, ...alive } = note;
        await db.notes.put({ ...alive, updatedAt: at });
        const cards = await db.cards.where('noteId').equals(id).toArray();
        await db.cards.bulkPut(
          cards.filter((c) => c.deletedAt === deletedAt).map(({ deletedAt: _bo, ...c }) => ({ ...c, updatedAt: at })),
        );
      });
    },
  };
};
