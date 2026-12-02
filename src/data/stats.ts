// Số liệu cho màn Thống kê, thanh streak/XP ở trang chủ, huy hiệu và giờ nhắc (GĐ 10).
import { studyDay } from '../core/queue';
import { type LadderCard, levelOf } from '../core/scheduler/ladder';
import { forecastFromCards } from '../core/sim/load';
import { dailyCounts, goalProgress, heatmapCells, retentionByFacet, type Streak, streakOf, xpOf } from '../core/stats';
import { countTables } from './backup';
import type { ChunkUpDB } from './db';
import { makeRepos } from './repositories';
import { loadSession } from './session';
import { makeShadowing } from './shadowing';

const DAY = 86_400_000;

/** Phần nhẹ: dùng cho trang chủ, huy hiệu và giờ nhắc */
export async function todayStatus(db: ChunkUpDB, now: Date) {
  const repos = makeRepos(db);
  const settings = await repos.settingsRepo.get();
  const s = await loadSession(db, now, { fuzz: false });
  const day = studyDay(now, settings.dayStartsAtHour);
  const todayLogs = await repos.logsRepo.listBetween(day.start, day.end);
  const logs = await db.reviewLogs.toArray();
  const studied = new Set(dailyCounts(logs, settings.dayStartsAtHour).keys());
  const last = logs.reduce<string | null>((m, l) => (m === null || l.reviewedAt > m ? l.reviewedAt : m), null);
  const remaining = s.queue.items.length;
  return {
    due: s.queue.items.filter((x) => x.kind === 'review').length,
    remaining,
    doneToday: todayLogs.length,
    goal: goalProgress(todayLogs.length, remaining),
    streak: streakOf(studied, day.key) as Streak,
    xp: xpOf(logs.length),
    xpToday: xpOf(todayLogs.length),
    studiedToday: todayLogs.length > 0,
    lastStudyAt: last ? new Date(last) : null,
  };
}

/** Phần đầy đủ cho màn Thống kê */
export async function statsOverview(db: ChunkUpDB, now: Date) {
  const repos = makeRepos(db);
  const settings = await repos.settingsRepo.get();
  const day = studyDay(now, settings.dayStartsAtHour);
  const [logs, notes, cards, session] = await Promise.all([
    db.reviewLogs.toArray(),
    repos.notesRepo.list(),
    db.cards.filter((c) => !c.deletedAt).toArray(),
    loadSession(db, now, { fuzz: false }),
  ]);
  const counts = dailyCounts(logs, settings.dayStartsAtHour);

  // Phân bố cấp (vườn trí nhớ): mọi cụm đang học, cả thư viện lẫn sổ tay
  const byNote = new Map<string, LadderCard[]>();
  for (const c of cards) {
    const l = byNote.get(c.noteId) ?? [];
    l.push({ facet: c.facet, mem: c.mem, retired: c.retired });
    byNote.set(c.noteId, l);
  }
  const levels: Record<string, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, mastered: 0 };
  for (const n of notes) {
    if (n.status === 'suspended') continue;
    const lv = n.status === 'mastered' ? 'mastered' : levelOf(byNote.get(n.id) ?? [], []);
    levels[String(lv)] = (levels[String(lv)] ?? 0) + 1;
  }

  const starts = Array.from({ length: 30 }, (_, i) => new Date(day.start.getTime() + i * DAY));
  const forecast = forecastFromCards(
    cards.filter((c) => !c.retired),
    starts,
    session.msPerReview,
  );

  return {
    todayKey: day.key,
    heatmap: heatmapCells(counts, day.key),
    totalReviews: logs.length,
    activeDays: counts.size,
    retention: retentionByFacet(logs, settings.retention, now),
    forecast,
    budgetMin: settings.dailyBudgetMin,
    levels,
  };
}

/** Mục Dung lượng (chốt 2026-12-02): tổng app đang dùng + số bản ghi từng bảng + bản ghi âm */
export async function storageUsage(db: ChunkUpDB) {
  const [tables, shadow, shadowCount] = await Promise.all([
    countTables(db),
    makeShadowing(db).usage(),
    db.shadowing.count(),
  ]);
  return { tables: [...tables, { table: 'shadowing', total: shadowCount, deleted: 0 }], audioBytes: shadow.audioBytes };
}
