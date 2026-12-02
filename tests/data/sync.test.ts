import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { makeSchedulers, type Rating } from '../../src/core/scheduler';
import { exportAll, importAll, mergeAll } from '../../src/data/backup';
import { ChunkUpDB } from '../../src/data/db';
import { makeNotebook } from '../../src/data/notebook';
import { makeRepos } from '../../src/data/repositories';

const NOW = new Date('2026-12-02T08:00:00.000Z');
const at = (d: number) => new Date(NOW.getTime() + d * 86_400_000);
const json = (x: unknown) => JSON.parse(JSON.stringify(x));
let n = 0;
const dbs: ChunkUpDB[] = [];
const fresh = () => {
  const d = new ChunkUpDB(`sync-${n++}`);
  dbs.push(d);
  return d;
};
afterEach(async () => {
  for (const d of dbs.splice(0)) await d.delete();
});

async function review(db: ChunkUpDB, cardId: string, rating: Rating, when: Date) {
  const r = makeRepos(db);
  const s = await makeSchedulers(await r.settingsRepo.get(), { fuzz: false });
  const card = await r.cardsRepo.get(cardId);
  if (!card) throw new Error('thiếu thẻ');
  const out = s[card.facet].review(card.mem, rating, when);
  await r.logsRepo.recordReview(
    { cardId, nextMem: out.card, revlog: out.revlog, auto: true, durationMs: 4000, hints: 0 },
    when,
  );
}

describe('đồng bộ máy tính ↔ điện thoại (gộp log rồi chạy lại FSRS)', () => {
  it('cùng một thẻ ôn ở hai máy: gộp hai chiều ra cùng trạng thái, bằng ôn tuần tự trên một máy', async () => {
    const pc = fresh();
    await makeNotebook(pc).add({ chunk: 'carry out', meaningVi: 'thực hiện' }, NOW);
    const cardId = (await pc.cards.toArray())[0]?.id as string;
    // Điện thoại bắt đầu từ bản sao của máy tính
    const phone = fresh();
    await importAll(phone, json(await exportAll(pc, NOW)));
    await review(pc, cardId, 3, at(0.01));
    await review(phone, cardId, 1, at(1));
    await review(pc, cardId, 3, at(2));

    const fromPc = json(await exportAll(pc, at(3)));
    const fromPhone = json(await exportAll(phone, at(3)));
    expect(await mergeAll(pc, fromPhone)).toMatchObject({ reviewLogs: 1 });
    expect(await mergeAll(phone, fromPc)).toMatchObject({ reviewLogs: 2 });

    const a = await pc.cards.get(cardId);
    const b = await phone.cards.get(cardId);
    expect(a?.mem.reps).toBe(3);
    expect(json(a?.mem)).toEqual(json(b?.mem));
    expect(a?.dueAt).toBe(b?.dueAt);
    expect(await pc.reviewLogs.count()).toBe(3);

    // Bằng đúng kết quả nếu ôn tuần tự 3 lượt Good · Again · Good trên một máy
    const one = fresh();
    await makeNotebook(one).add({ chunk: 'carry out', meaningVi: 'thực hiện' }, NOW);
    const id1 = (await one.cards.toArray())[0]?.id as string;
    await review(one, id1, 3, at(0.01));
    await review(one, id1, 1, at(1));
    await review(one, id1, 3, at(2));
    const c = await one.cards.get(id1);
    expect({ ...json(a?.mem), cardId: '' }).toEqual({ ...json(c?.mem), cardId: '' });
  });

  it('thẻ chỉ ôn ở một máy: giữ nguyên trạng thái của máy đó', async () => {
    const pc = fresh();
    await makeNotebook(pc).add({ chunk: 'look after', meaningVi: 'chăm sóc' }, NOW);
    const cardId = (await pc.cards.toArray())[0]?.id as string;
    const phone = fresh();
    await importAll(phone, json(await exportAll(pc, NOW)));
    await review(phone, cardId, 4, at(1));
    await mergeAll(pc, json(await exportAll(phone, at(2))));
    expect(json((await pc.cards.get(cardId))?.mem)).toEqual(json((await phone.cards.get(cardId))?.mem));
  });
});
