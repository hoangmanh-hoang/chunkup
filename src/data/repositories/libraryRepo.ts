import { z } from 'zod';
import { libraryChunkSchema } from '../../core/schemas';
import type { Level, LibraryChunk, Pack, Topic } from '../../core/types';
import type { ChunkUpDB } from '../db';

export interface LibraryFilter {
  pack?: Pack;
  level?: Level;
  topic?: Topic;
}

/** Cụm thư viện người học đánh dấu "đã biết": lưu một dòng trong bảng settings, không đổi schema DB */
const KNOWN_KEY = 'knownLibrary';

export const makeLibraryRepo = (db: ChunkUpDB) => ({
  async known(): Promise<Set<string>> {
    const row = await db.settings.get(KNOWN_KEY);
    return new Set(
      z
        .array(z.string())
        .catch([])
        .parse(row?.value ?? []),
    );
  },

  /** Đánh dấu / bỏ đánh dấu "đã biết". Chỉ đổi danh sách này, không đụng tới note hay lịch ôn. */
  async setKnown(id: string, known: boolean, now: Date): Promise<void> {
    await db.transaction('rw', db.settings, async () => {
      const row = await db.settings.get(KNOWN_KEY);
      const set = new Set(
        z
          .array(z.string())
          .catch([])
          .parse(row?.value ?? []),
      );
      if (known) set.add(id);
      else set.delete(id);
      const at = now.toISOString();
      await db.settings.put({ key: KNOWN_KEY, value: [...set].sort(), createdAt: row?.createdAt ?? at, updatedAt: at });
    });
  },

  get: (id: string): Promise<LibraryChunk | undefined> => db.library.get(id),
  count: (): Promise<number> => db.library.count(),

  /** Thư viện chỉ vài nghìn mục nên lọc trong bộ nhớ là đủ nhanh */
  list: (filter: LibraryFilter = {}): Promise<LibraryChunk[]> =>
    db.library
      .filter(
        (c) =>
          (!filter.pack || c.pack === filter.pack) &&
          (!filter.level || c.level === filter.level) &&
          (!filter.topic || c.topics.includes(filter.topic)),
      )
      .toArray(),

  /** Thêm mới hoặc ghi đè theo id. Một mục hỏng thì không ghi mục nào. */
  async upsertMany(chunks: unknown): Promise<number> {
    const rows = z.array(libraryChunkSchema).parse(chunks);
    await db.transaction('rw', db.library, () => db.library.bulkPut(rows));
    return rows.length;
  },
});
