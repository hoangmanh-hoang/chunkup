// Phần "trong máy" của một lần tra (không cần mạng): gợi ý cụm, cụm thư viện khớp, đã lưu chưa;
// và lưu từ bong bóng vào sổ tay kèm câu gốc + link (docs/08 GĐ 8 "Xong khi").
import { type SuggestSource, suggestChunks } from '../core/chunks/suggest';
import type { LookupRequest, LookupResult } from '../core/lookup';
import type { ChunkUpDB } from './db';
import { DuplicateNoteError, makeNotebook } from './notebook';
import { makeRepos } from './repositories';

const keyOf = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

export interface SaveFromWeb {
  chunk: string;
  meaningVi: string;
  meaningEn?: string;
  sentence: string;
  url: string;
  title: string;
  libraryId?: string;
}

export const makeLookupLocal = (db: ChunkUpDB) => {
  const repos = makeRepos(db);
  const notebook = makeNotebook(db);
  // Mẫu match của thư viện ít khi đổi: giữ trong bộ nhớ của worker, không đọc lại mỗi lần tra
  let sources: Promise<SuggestSource[]> | null = null;
  const librarySources = () => {
    sources ??= repos.libraryRepo.list().then((l) => l.map((c) => ({ id: c.id, chunk: c.chunk, match: c.match })));
    return sources;
  };

  async function local(
    req: LookupRequest,
  ): Promise<Pick<LookupResult, 'suggestions' | 'library' | 'savedChunks' | 'voice'>> {
    const [lib, notes, settings] = await Promise.all([
      librarySources(),
      repos.notesRepo.list(),
      repos.settingsRepo.get(),
    ]);
    // Sổ tay cũng là nguồn gợi ý: cụm đã lưu mà có mẫu match (mượn từ thư viện) cũng khớp được
    const suggestions = suggestChunks(req.sentence, req.selStart, req.selEnd, lib);
    // Luôn có lựa chọn "đúng chữ đã bôi đen" để lưu nguyên văn
    if (!suggestions.some((s) => keyOf(s.chunk) === keyOf(req.text)))
      suggestions.push({ chunk: req.text, from: 'selection' });
    const top = suggestions.find((s) => s.libraryId);
    const chunk = top?.libraryId ? await repos.libraryRepo.get(top.libraryId) : undefined;
    const savedKeys = new Set(notes.map((n) => keyOf(n.chunk)));
    const savedLib = new Set(notes.flatMap((n) => (n.libraryId ? [n.libraryId] : [])));
    const savedChunks = suggestions
      .filter((s) => savedKeys.has(keyOf(s.chunk)) || (s.libraryId && savedLib.has(s.libraryId)))
      .map((s) => keyOf(s.chunk));
    if (savedKeys.has(keyOf(req.sentence))) savedChunks.push(keyOf(req.sentence));
    return {
      suggestions,
      ...(chunk
        ? {
            library: {
              id: chunk.id,
              chunk: chunk.chunk,
              pattern: chunk.pattern,
              meaningVi: chunk.meaning_vi_chunk,
              ...(chunk.meaning_en_chunk ? { meaningEn: chunk.meaning_en_chunk } : {}),
              level: chunk.level,
            },
          }
        : {}),
      savedChunks,
      voice: settings.voice,
    };
  }

  /** Lưu vào sổ tay; đã có thì trả về cụm cũ (không báo lỗi — bong bóng chỉ cần biết "đã lưu") */
  async function save(input: SaveFromWeb, now: Date) {
    try {
      const note = await notebook.add(
        {
          chunk: input.chunk,
          meaningVi: input.meaningVi,
          ...(input.meaningEn ? { meaningEn: input.meaningEn } : {}),
          sentence: input.sentence,
          ...(input.libraryId ? { libraryId: input.libraryId } : {}),
          source: { url: input.url, title: input.title, sentence: input.sentence },
        },
        now,
      );
      return { noteId: note.id, duplicate: false };
    } catch (e) {
      if (e instanceof DuplicateNoteError) return { noteId: e.existing.id, duplicate: true };
      throw e;
    }
  }

  return { local, save, resetCache: () => (sources = null) };
};
