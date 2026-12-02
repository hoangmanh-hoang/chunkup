import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ReviewLogRow } from '../../src/core/types';
import { ChunkUpDB } from '../../src/data/db';
import { makeNotebook } from '../../src/data/notebook';
import { ensureLibrary } from '../../src/data/seed';
import { statsOverview, storageUsage, todayStatus } from '../../src/data/stats';

const NOW = new Date(2026, 11, 2, 20, 0);
let db: ChunkUpDB;
let n = 0;
beforeEach(async () => {
  db = new ChunkUpDB(`stats-${n++}`);
  await ensureLibrary(db, NOW);
});
afterEach(async () => {
  await db.delete();
});

const log = (daysAgo: number, rating: 1 | 3 = 3): ReviewLogRow =>
  ({
    id: crypto.randomUUID(),
    cardId: 'c',
    noteId: 'x',
    facet: 'recognize',
    reviewedAt: new Date(NOW.getTime() - daysAgo * 86_400_000).toISOString(),
    rating,
    auto: true,
    durationMs: 5000,
    hints: 0,
    revlog: { state: 2 },
    createdAt: NOW.toISOString(),
  }) as unknown as ReviewLogRow;

describe('thống kê', () => {
  it('DB mới: streak 0, còn việc hôm nay, chưa có XP', async () => {
    const t = await todayStatus(db, NOW);
    expect(t).toMatchObject({ doneToday: 0, xp: 0, studiedToday: false, lastStudyAt: null });
    expect(t.streak.days).toBe(0);
    expect(t.remaining).toBeGreaterThan(0);
  });

  it('log 3 ngày liền + hôm nay: streak 4, XP 10/lượt, lịch nhiệt có số', async () => {
    await db.reviewLogs.bulkAdd([log(0), log(0), log(1), log(2, 1), log(3)]);
    const t = await todayStatus(db, NOW);
    expect(t.streak).toMatchObject({ days: 4, studiedToday: true });
    expect(t).toMatchObject({ xp: 50, xpToday: 20, doneToday: 2 });
    const o = await statsOverview(db, NOW);
    expect(o.heatmap.at(-1)).toEqual({ key: '2026-12-02', count: 2 });
    expect(o.activeDays).toBe(4);
    expect(o.retention[0]).toMatchObject({ facet: 'recognize', n: 5, rate: 0.8 });
    expect(o.forecast).toHaveLength(30);
  });

  it('phân bố cấp gồm cụm sổ tay; dung lượng có bảng shadowing', async () => {
    await makeNotebook(db).add({ chunk: 'look after', meaningVi: 'chăm sóc' }, NOW);
    const o = await statsOverview(db, NOW);
    expect(o.levels['0']).toBe(1);
    // Thẻ đã ôn, đến hạn sau 3 ngày → dự báo có phút ở ngày thứ 4
    const c = (await db.cards.toArray())[0];
    if (!c) throw new Error('thiếu thẻ');
    const due = new Date(NOW.getTime() + 3 * 86_400_000);
    await db.cards.put({ ...c, mem: { ...c.mem, reps: 3, dueAt: due }, dueAt: due.toISOString() });
    const f = (await statsOverview(db, NOW)).forecast;
    expect(f[3]).toBeGreaterThan(0);
    expect(f[0]).toBe(0);
    const u = await storageUsage(db);
    expect(u.tables.map((x) => x.table)).toContain('shadowing');
    expect(u.audioBytes).toBe(0);
  });
});
