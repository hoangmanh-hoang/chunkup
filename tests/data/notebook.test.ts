import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import starter from '../../data/seed/starter-sample.json';
import { parseNotebookCsv } from '../../src/core/notebook/csv';
import { filterNotebook, normalizeTags } from '../../src/core/notebook/filter';
import { ChunkUpDB } from '../../src/data/db';
import { DuplicateNoteError, makeNotebook } from '../../src/data/notebook';
import { makeRepos } from '../../src/data/repositories';
import { ensureLibrary } from '../../src/data/seed';
import { loadSession } from '../../src/data/session';

const NOW = new Date('2026-12-02T08:00:00.000Z');
const TOMORROW = new Date('2026-12-03T08:00:00.000Z');
const dbs: ChunkUpDB[] = [];
let n = 0;
afterEach(async () => {
  for (const db of dbs.splice(0)) await db.delete();
});
async function setup() {
  const db = new ChunkUpDB(`nb-${n++}`);
  dbs.push(db);
  await ensureLibrary(db, NOW, starter);
  return { db, nb: makeNotebook(db) };
}
const FIVE = ['give up', 'look after', 'run out of', 'put off', 'figure out'];

describe('Sổ tay (docs/08 GĐ 7)', () => {
  it('thêm tay 5 cụm: mỗi cụm có đúng một thẻ recognize; hôm sau nằm trong phiên ôn, trước cụm thư viện', async () => {
    const { db, nb } = await setup();
    for (const c of FIVE) await nb.add({ chunk: c, meaningVi: `nghĩa ${c}`, sentence: `I ${c} it.` }, NOW);
    const cards = await db.cards.toArray();
    expect(cards).toHaveLength(5);
    expect(new Set(cards.map((c) => c.facet))).toEqual(new Set(['recognize']));
    const { queue, contents } = await loadSession(db, TOMORROW, { fuzz: false });
    const kinds = queue.items.map((i) => i.kind);
    const notebookIdx = kinds.flatMap((k, i) => (k === 'new-note' ? [i] : []));
    const libIdx = kinds.flatMap((k, i) => (k === 'new-library' ? [i] : []));
    expect(notebookIdx).toHaveLength(5);
    expect(Math.max(...notebookIdx)).toBeLessThan(Math.min(...libIdx, Number.POSITIVE_INFINITY));
    const first = queue.items[0];
    expect(first && 'noteId' in first && contents.get(first.noteId)?.examples[0]?.en).toMatch(/^I .* it\.$/);
  });

  it('chọn gợi ý thư viện: mượn nghĩa/khung, cụm thư viện đó không bị giới thiệu lại', async () => {
    const { db, nb } = await setup();
    const note = await nb.add({ chunk: 'allow sb to do sth', meaningVi: '', libraryId: 'allow-sb-to-v' }, NOW);
    expect(note).toMatchObject({ origin: 'notebook', libraryId: 'allow-sb-to-v' });
    expect(note.meaningVi).not.toBe('');
    const { queue } = await loadSession(db, TOMORROW, { fuzz: false });
    expect(queue.items.some((i) => i.kind === 'new-library' && i.libraryId === 'allow-sb-to-v')).toBe(false);
  });

  it('trùng cụm (không phân biệt hoa thường, khoảng trắng) thì báo lỗi; xoá mềm rồi thêm lại được', async () => {
    const { nb } = await setup();
    const a = await nb.add({ chunk: 'give up', meaningVi: 'x' }, NOW);
    await expect(nb.add({ chunk: '  Give   UP ', meaningVi: 'y' }, NOW)).rejects.toBeInstanceOf(DuplicateNoteError);
    await nb.remove(a.id, NOW);
    expect((await nb.items()).length).toBe(0);
    await expect(nb.add({ chunk: 'give up', meaningVi: 'y' }, NOW)).resolves.toBeTruthy();
  });

  it('sửa: đổi nghĩa, nhãn; đổi cụm trùng cụm khác thì chặn', async () => {
    const { nb, db } = await setup();
    const a = await nb.add({ chunk: 'give up', meaningVi: 'x' }, NOW);
    await nb.add({ chunk: 'put off', meaningVi: 'x' }, NOW);
    await nb.update(a.id, { meaningVi: 'từ bỏ', tags: normalizeTags('Công việc, #thói quen') }, TOMORROW);
    expect(await makeRepos(db).notesRepo.get(a.id)).toMatchObject({
      meaningVi: 'từ bỏ',
      tags: ['công-việc', 'thói-quen'],
    });
    await expect(nb.update(a.id, { chunk: 'PUT OFF' }, TOMORROW)).rejects.toBeInstanceOf(DuplicateNoteError);
  });

  it('nhập CSV: thêm dòng mới, bỏ dòng trùng sổ tay, gắn nhãn chung', async () => {
    const { nb } = await setup();
    await nb.add({ chunk: 'give up', meaningVi: 'x' }, NOW);
    const csv = parseNotebookCsv(
      'chunk,meaning_vi,sentence\ngive up,từ bỏ,\nlook after,chăm sóc,She looks after her mum.\n',
    );
    expect(await nb.importRows(csv.rows, ['csv'], NOW)).toEqual({ added: 1, skipped: ['give up'] });
    const items = await nb.items();
    expect(filterNotebook(items, { tag: 'csv' }).map((i) => i.note.chunk)).toEqual(['look after']);
  });

  it('lọc: tìm không dấu theo nghĩa, theo nguồn, theo cấp của cụm thư viện', async () => {
    const { nb } = await setup();
    await nb.add({ chunk: 'look after', meaningVi: 'chăm sóc' }, NOW);
    await nb.add({ chunk: 'allow sb to do sth', meaningVi: '', libraryId: 'allow-sb-to-v' }, NOW);
    await nb.add(
      {
        chunk: 'run out of',
        meaningVi: 'hết',
        source: { url: 'https://x.test/a', title: 'A', sentence: 'We ran out of milk.' },
      },
      new Date(NOW.getTime() + 1000),
    );
    const items = await nb.items();
    expect(filterNotebook(items, { q: 'cham soc' }).map((i) => i.note.chunk)).toEqual(['look after']);
    expect(filterNotebook(items, { source: 'web' }).map((i) => i.note.chunk)).toEqual(['run out of']);
    const lvl = items.find((i) => i.note.libraryId)?.level;
    expect(lvl).toBeTruthy();
    expect(filterNotebook(items, { level: lvl }).map((i) => i.note.chunk)).toContain('allow sb to do sth');
    // Mới thêm lên đầu
    expect(filterNotebook(items, {})[0]?.note.chunk).toBe('run out of');
  });
});
