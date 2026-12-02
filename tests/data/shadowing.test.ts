import 'fake-indexeddb/auto';
import { Dexie } from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { ChunkUpDB } from '../../src/data/db';
import { makeShadowing } from '../../src/data/shadowing';

const NOW = new Date('2026-12-02T08:00:00.000Z');
const at = (min: number) => new Date(NOW.getTime() + min * 60_000);
const blob = (bytes: number) => new Blob([new Uint8Array(bytes)], { type: 'audio/webm' });
let n = 0;
const dbs: Dexie[] = [];
const fresh = () => {
  const d = new ChunkUpDB(`shadow-${n++}`);
  dbs.push(d);
  return d;
};
afterEach(async () => {
  for (const d of dbs.splice(0)) await d.delete();
});

describe('lưu nhại theo', () => {
  it('mỗi câu một dòng: bản ghi mới thay bản cũ, giữ điểm cao nhất, đếm lượt', async () => {
    const sh = makeShadowing(fresh());
    await sh.saveAttempt(
      { sentence: 'Carry out the plan.', score: 90, transcript: 'carry out the plan', audio: blob(100) },
      NOW,
    );
    const { row } = await sh.saveAttempt(
      { sentence: 'carry out the plan', score: 60, transcript: 'carry the plan', audio: blob(50) },
      at(1),
    );
    expect(row).toMatchObject({ attempts: 2, lastScore: 60, bestScore: 90, audioBytes: 50 });
    expect(await sh.usage()).toEqual({ sentences: 1, audioBytes: 50 });
  });

  it('vượt trần: bỏ âm thanh câu cũ nhất trước, giữ điểm, không đụng bản vừa ghi', async () => {
    const sh = makeShadowing(fresh(), 250);
    await sh.saveAttempt({ sentence: 'one', score: 80, transcript: '', audio: blob(100) }, at(0));
    await sh.saveAttempt({ sentence: 'two', score: 80, transcript: '', audio: blob(100) }, at(1));
    const r = await sh.saveAttempt({ sentence: 'three', score: 70, transcript: '', audio: blob(100) }, at(2));
    expect(r.dropped).toBe(1);
    expect(await sh.get('one')).toMatchObject({ audio: null, audioBytes: 0, bestScore: 80 });
    expect((await sh.get('three'))?.audioBytes).toBe(100);
    expect(await sh.clearAudio()).toBe(2);
    expect((await sh.usage()).audioBytes).toBe(0);
  });
});

describe('migration v1 → v2', () => {
  it('DB cũ (v1) mở bằng bản mới: dữ liệu cũ còn nguyên, có thêm bảng shadowing', async () => {
    const name = `mig-${n++}`;
    const old = new Dexie(name);
    old.version(1).stores({
      library: 'id, level, pack, *topics, headword',
      notes: 'id, status, origin, libraryId, updatedAt, *tags',
      cards: 'id, noteId, facet, dueAt, [noteId+facet]',
      reviewLogs: 'id, cardId, noteId, reviewedAt',
      cache: 'key, kind, createdAt',
      settings: 'key',
    });
    await old.table('settings').put({ key: 'x', value: 1, createdAt: 'a', updatedAt: 'a' });
    await old.table('notes').put({ id: 'n1', status: 'new', origin: 'notebook', updatedAt: 'a', tags: [] });
    old.close();
    const db = new ChunkUpDB(name);
    dbs.push(db);
    await db.open();
    expect(db.verno).toBe(2);
    expect(await db.settings.get('x')).toMatchObject({ value: 1 });
    expect(await db.notes.count()).toBe(1);
    expect(await db.shadowing.count()).toBe(0);
  });
});
