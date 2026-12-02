import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { makeSchedulers } from '../../src/core/scheduler';
import { ChunkUpDB } from '../../src/data/db';
import { makeNotebook } from '../../src/data/notebook';
import { makeRepos } from '../../src/data/repositories';
import { ensureLibrary } from '../../src/data/seed';
import { makeSync } from '../../src/data/sync';
import { FakeDir } from '../helpers/fakeDir';

const NOW = new Date('2026-12-02T08:00:00.000Z');
const at = (d: number) => new Date(NOW.getTime() + d * 86_400_000);
let n = 0;
const dbs: ChunkUpDB[] = [];
const fresh = async () => {
  const d = new ChunkUpDB(`syncdir-${n++}`);
  dbs.push(d);
  await ensureLibrary(d, NOW);
  return d;
};
afterEach(async () => {
  for (const d of dbs.splice(0)) await d.delete();
});

describe('đồng bộ qua thư mục OneDrive', () => {
  it('máy tính → điện thoại mới → điện thoại ôn → máy tính gộp lại', async () => {
    const onedrive = new FakeDir();
    const pcDb = await fresh();
    const phoneDb = await fresh();
    const pc = makeSync(pcDb, 'pc', () => onedrive);
    const phone = makeSync(phoneDb, 'phone', () => onedrive);
    await pc.setDir({}, NOW);
    await phone.setDir({}, NOW);

    await makeNotebook(pcDb).add({ chunk: 'carry out', meaningVi: 'thực hiện' }, NOW);
    expect(await pc.syncNow(NOW)).toEqual({ merged: null, wrote: 'chunkup-sync-pc.json' });

    // Điện thoại mới: nhập thẳng dữ liệu máy tính
    const first = await phone.syncNow(at(0.1));
    expect(first.merged).toMatchObject({ notes: 1, cards: 1 });
    expect(onedrive.files.has('chunkup-sync-phone.json')).toBe(true);

    // Ôn trên điện thoại rồi đồng bộ
    const r = makeRepos(phoneDb);
    const card = (await phoneDb.cards.toArray())[0];
    if (!card) throw new Error('thiếu thẻ');
    const s = await makeSchedulers(await r.settingsRepo.get(), { fuzz: false });
    const out = s.recognize.review(card.mem, 3, at(1));
    await r.logsRepo.recordReview(
      { cardId: card.id, nextMem: out.card, revlog: out.revlog, auto: true, durationMs: 3000, hints: 0 },
      at(1),
    );
    await phone.syncNow(at(1.1));

    const back = await pc.syncNow(at(2));
    expect(back.merged).toMatchObject({ reviewLogs: 1 });
    expect((await pcDb.cards.get(card.id))?.mem.reps).toBe(1);
    expect((await pc.status()).lastAt).toBe(at(2).toISOString());
    // Khoá thư mục đồng bộ là của riêng từng máy, không đi theo file
    expect(onedrive.files.get('chunkup-sync-pc.json')).not.toContain('syncDir');
  });

  it('chưa chọn thư mục thì báo lỗi rõ', async () => {
    const sync = makeSync(await fresh(), 'pc', () => undefined);
    await expect(sync.syncNow(NOW)).rejects.toThrow('Chưa chọn thư mục đồng bộ');
  });
});
