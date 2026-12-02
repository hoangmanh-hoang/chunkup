import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import starter from '../../data/seed/starter-sample.json';
import { ChunkUpDB } from '../../src/data/db';
import { libraryOverview } from '../../src/data/library';
import { makeRepos } from '../../src/data/repositories';
import { ensureLibrary } from '../../src/data/seed';
import { introduceLibraryChunk, loadSession } from '../../src/data/session';

const D = (day: number, h = 9) => new Date(2026, 11, day, h);
let db: ChunkUpDB;
let n = 0;
beforeEach(async () => {
  db = new ChunkUpDB(`lib-${n++}`);
  await ensureLibrary(db, D(2), starter);
});
afterEach(async () => {
  await db.delete();
});

describe('Màn Thư viện — dữ liệu', () => {
  it('ban đầu 17 cụm đều "chưa học"', async () => {
    const items = await libraryOverview(db);
    expect(items).toHaveLength(17);
    expect(items.every((x) => x.status === 'new' && x.level === null)).toBe(true);
  });

  it('đánh dấu đã biết → không còn là cụm mới trong phiên học; bỏ đánh dấu → quay lại', async () => {
    const { libraryRepo } = makeRepos(db);
    const first = (await loadSession(db, D(2), { fuzz: false })).queue.items[0];
    if (first?.kind !== 'new-library') throw new Error();
    await libraryRepo.setKnown(first.libraryId, true, D(2));
    expect((await libraryOverview(db)).find((x) => x.chunk.id === first.libraryId)?.status).toBe('known');
    const after = await loadSession(db, D(2), { fuzz: false });
    expect(after.queue.items.some((x) => x.kind === 'new-library' && x.libraryId === first.libraryId)).toBe(false);

    await libraryRepo.setKnown(first.libraryId, false, D(2));
    const back = await loadSession(db, D(2), { fuzz: false });
    expect(back.queue.items[0]).toMatchObject({ kind: 'new-library', libraryId: first.libraryId });
  });

  it('cụm đang học hiện cấp thật', async () => {
    const s = await loadSession(db, D(2), { fuzz: false });
    const lib = await makeRepos(db).libraryRepo.get('allow-sb-to-v');
    if (!lib) throw new Error();
    await introduceLibraryChunk(db, lib, s.schedulers, D(2));
    const it = (await libraryOverview(db)).find((x) => x.chunk.id === 'allow-sb-to-v');
    expect(it).toMatchObject({ status: 'learning', level: 0 });
  });

  it('danh sách đã biết đi theo bản sao lưu (nằm trong bảng settings)', async () => {
    const { libraryRepo, backupRepo } = makeRepos(db);
    await libraryRepo.setKnown('depend-on', true, D(2));
    const file = await backupRepo.exportAll(D(2));
    expect(file.tables.settings.find((r) => r.key === 'knownLibrary')?.value).toEqual(['depend-on']);
  });
});

describe('Màn Chi tiết cụm — dữ liệu', async () => {
  const { chunkDetail } = await import('../../src/data/library');
  it('trả nội dung thư viện + trạng thái; id lạ thì null', async () => {
    const d = await chunkDetail(db, 'allow-sb-to-v');
    expect(d?.item.chunk.chunk).toBe('allow someone to do something');
    expect(d?.item.status).toBe('new');
    expect(d?.ownExamples).toEqual([]);
    expect(await chunkDetail(db, 'khong-co')).toBeNull();
  });
});
