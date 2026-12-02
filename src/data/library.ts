// Dữ liệu cho màn Thư viện: mỗi cụm thư viện kèm trạng thái (chưa học / đang học / đã biết) và cấp.
import type { LibraryItem } from '../core/library/filter';
import { type LadderCard, levelOf } from '../core/scheduler/ladder';
import type { Example } from '../core/types';
import type { ChunkUpDB } from './db';
import { makeRepos } from './repositories';

export interface ChunkDetail {
  item: LibraryItem;
  /** Câu người học tự lưu/tự viết (từ note), nếu đang học cụm này */
  ownExamples: Example[];
}

/** Màn Chi tiết cụm: nội dung thư viện + trạng thái + câu của người học */
export async function chunkDetail(db: ChunkUpDB, libraryId: string): Promise<ChunkDetail | null> {
  const repos = makeRepos(db);
  const item = (await libraryOverview(db)).find((x) => x.chunk.id === libraryId);
  if (!item) return null;
  const note = await repos.notesRepo.findByLibraryId(libraryId);
  return { item, ownExamples: (note?.examples ?? []).filter((e) => e.origin !== 'library') };
}

export async function libraryOverview(db: ChunkUpDB): Promise<LibraryItem[]> {
  const repos = makeRepos(db);
  const [library, notes, cards, known] = await Promise.all([
    repos.libraryRepo.list(),
    repos.notesRepo.list({ origin: 'library' }),
    db.cards.filter((c) => !c.deletedAt).toArray(),
    repos.libraryRepo.known(),
  ]);
  const noteByLib = new Map(notes.filter((n) => n.libraryId).map((n) => [n.libraryId as string, n]));
  const cardsByNote = new Map<string, LadderCard[]>();
  for (const c of cards) {
    const list = cardsByNote.get(c.noteId) ?? [];
    list.push({ facet: c.facet, mem: c.mem, retired: c.retired });
    cardsByNote.set(c.noteId, list);
  }
  return library.map((chunk) => {
    const note = noteByLib.get(chunk.id);
    // Đang học thì ưu tiên hiện cấp thật, kể cả khi lỡ đánh dấu "đã biết" sau đó
    if (note) {
      const level = note.status === 'mastered' ? 'mastered' : levelOf(cardsByNote.get(note.id) ?? [], []);
      return { chunk, status: 'learning', level };
    }
    return { chunk, status: known.has(chunk.id) ? 'known' : 'new', level: null };
  });
}
