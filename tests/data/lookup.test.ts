import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ChunkUpDB } from '../../src/data/db';
import { makeLookupLocal } from '../../src/data/lookup';
import { makeRepos } from '../../src/data/repositories';
import { ensureLibrary } from '../../src/data/seed';

const NOW = new Date('2026-12-02T08:00:00.000Z');
let db: ChunkUpDB;
let n = 0;
beforeEach(async () => {
  db = new ChunkUpDB(`lookup-${n++}`);
  await ensureLibrary(db, NOW);
});
afterEach(async () => {
  await db.delete();
});

const sentence = 'We made some adjustments to the schedule after the meeting.';
const req = {
  text: 'adjustments',
  sentence,
  selStart: sentence.indexOf('adjustments'),
  selEnd: sentence.indexOf('adjustments') + 11,
};

describe('tra từ: phần trong máy', () => {
  it('gợi ý cụm thư viện trước, luôn có lựa chọn đúng chữ bôi đen', async () => {
    const r = await makeLookupLocal(db).local(req);
    expect(r.suggestions[0]).toMatchObject({ chunk: 'make an adjustment to something', from: 'library' });
    expect(r.library).toMatchObject({ chunk: 'make an adjustment to something' });
    expect(r.suggestions.at(-1)).toMatchObject({ chunk: 'adjustments', from: 'selection' });
    expect(r.savedChunks).toEqual([]);
  });

  it('Xong khi: lưu từ web → có trong sổ tay kèm câu gốc + link; lưu lần 2 báo đã có', async () => {
    const lk = makeLookupLocal(db);
    const input = {
      chunk: 'make some adjustments to',
      meaningVi: 'điều chỉnh',
      sentence,
      url: 'https://example.com/a',
      title: 'Bài báo',
    };
    const a = await lk.save(input, NOW);
    expect(a.duplicate).toBe(false);
    const note = await makeRepos(db).notesRepo.get(a.noteId);
    expect(note).toMatchObject({
      origin: 'notebook',
      chunk: 'make some adjustments to',
      source: { url: 'https://example.com/a', title: 'Bài báo', sentence },
      examples: [{ en: sentence, origin: 'web' }],
    });
    expect(await lk.save(input, NOW)).toEqual({ noteId: a.noteId, duplicate: true });
    const again = await lk.local(req);
    expect(again.savedChunks).toContain('make some adjustments to');
  });
});
