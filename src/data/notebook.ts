// Sổ tay cá nhân (docs/08 GĐ 7): thêm/sửa/xoá mềm/lọc, nhập CSV. Mọi đọc/ghi đi qua repository.
import type { CsvRow } from '../core/notebook/csv';
import { type NotebookItem, sourceKind } from '../core/notebook/filter';
import { makeSchedulers } from '../core/scheduler';
import type { Example, FsrsCard, Note, NoteSource } from '../core/types';
import type { ChunkUpDB } from './db';
import { makeRepos } from './repositories';

export interface NoteInput {
  chunk: string;
  meaningVi: string;
  /** Nghĩa tiếng Anh (nhập ở chế độ English) */
  meaningEn?: string;
  /** Câu gốc (dán vào hoặc lấy từ web) */
  sentence?: string;
  /** Gợi ý chọn từ thư viện: note dùng thêm ví dụ, biến thể, mẫu match của cụm đó */
  libraryId?: string;
  tags?: string[];
  source?: NoteSource;
}

const keyOf = (chunk: string) => chunk.trim().toLowerCase().replace(/\s+/g, ' ');

export class DuplicateNoteError extends Error {
  constructor(public existing: Note) {
    super(`Sổ tay đã có "${existing.chunk}"`);
  }
}

export const makeNotebook = (db: ChunkUpDB) => {
  const repos = makeRepos(db);

  async function findDuplicate(input: NoteInput, live: Note[]): Promise<Note | undefined> {
    const k = keyOf(input.chunk);
    return live.find((n) => keyOf(n.chunk) === k || (!!input.libraryId && n.libraryId === input.libraryId));
  }

  async function addOne(input: NoteInput, now: Date, live: Note[], newCard: (at: Date) => FsrsCard) {
    const chunk = input.chunk.trim().replace(/\s+/g, ' ');
    if (!chunk) throw new Error('Cụm không được để trống');
    const dup = await findDuplicate(input, live);
    if (dup) throw new DuplicateNoteError(dup);
    const lib = input.libraryId ? await repos.libraryRepo.get(input.libraryId) : undefined;
    const examples: Example[] = input.sentence?.trim()
      ? [{ en: input.sentence.trim(), vi: '', origin: input.source?.url ? 'web' : 'user' }]
      : [];
    const { note } = await repos.notesRepo.create(
      {
        // Sổ tay luôn là 'notebook' (được ưu tiên trước cụm thư viện mới); libraryId chỉ để mượn nội dung
        origin: 'notebook',
        ...(lib ? { libraryId: lib.id, pattern: lib.pattern } : {}),
        chunk,
        meaningVi: input.meaningVi.trim() || lib?.meaning_vi_chunk || '',
        ...(input.meaningEn?.trim() ? { meaningEn: input.meaningEn.trim() } : {}),
        examples,
        ...(input.source ? { source: input.source } : {}),
        tags: input.tags ?? [],
        status: 'new',
        leech: false,
      },
      newCard(now),
      now,
    );
    live.push(note);
    return note;
  }

  const schedulers = async () => makeSchedulers(await repos.settingsRepo.get(), { fuzz: false });

  return {
    async add(input: NoteInput, now: Date): Promise<Note> {
      const s = await schedulers();
      return addOne(input, now, await repos.notesRepo.list(), (at) => s.recognize.newCard(at));
    },

    /** Nhập nhiều dòng CSV; trùng với sổ tay thì bỏ qua và báo lại */
    async importRows(rows: readonly CsvRow[], tags: string[], now: Date) {
      const s = await schedulers();
      const live = await repos.notesRepo.list();
      const added: Note[] = [];
      const skipped: string[] = [];
      for (const r of rows) {
        try {
          added.push(
            await addOne({ chunk: r.chunk, meaningVi: r.meaningVi, sentence: r.sentence, tags }, now, live, (at) =>
              s.recognize.newCard(at),
            ),
          );
        } catch (e) {
          if (e instanceof DuplicateNoteError) skipped.push(r.chunk);
          else throw e;
        }
      }
      return { added: added.length, skipped };
    },

    async items(): Promise<NotebookItem[]> {
      const [notes, library, cards] = await Promise.all([
        repos.notesRepo.list(),
        repos.libraryRepo.list(),
        db.cards.filter((c) => !c.deletedAt && !c.retired).toArray(),
      ]);
      const lib = new Map(library.map((c) => [c.id, c]));
      const due = new Map<string, string>();
      for (const c of cards) {
        const d = due.get(c.noteId);
        if (!d || c.dueAt < d) due.set(c.noteId, c.dueAt);
      }
      return notes.map((note) => {
        const l = note.libraryId ? lib.get(note.libraryId) : undefined;
        return {
          note,
          level: l?.level,
          topics: l?.topics ?? [],
          source: sourceKind(note),
          dueAt: due.get(note.id),
          ...(l?.meaning_en_chunk ? { libMeaningEn: l.meaning_en_chunk } : {}),
        };
      });
    },

    async update(
      id: string,
      patch: { chunk?: string; meaningVi?: string; meaningEn?: string; tags?: string[]; examples?: Example[] },
      now: Date,
    ) {
      if (patch.chunk !== undefined) {
        const k = keyOf(patch.chunk);
        if (!k) throw new Error('Cụm không được để trống');
        const dup = (await repos.notesRepo.list()).find((n) => n.id !== id && keyOf(n.chunk) === k);
        if (dup) throw new DuplicateNoteError(dup);
        patch = { ...patch, chunk: patch.chunk.trim().replace(/\s+/g, ' ') };
      }
      return repos.notesRepo.update(id, patch, now);
    },
    remove: (id: string, now: Date) => repos.notesRepo.softDelete(id, now),
    restore: (id: string, now: Date) => repos.notesRepo.restore(id, now),
  };
};
