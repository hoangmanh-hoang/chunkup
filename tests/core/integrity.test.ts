import { describe, expect, it } from 'vitest';
import { checkIntegrity } from '../../src/core/backup/integrity';
import { makeSchedulers } from '../../src/core/scheduler';
import { DEFAULT_SETTINGS } from '../../src/core/settings';
import type { CardRow, Note, ReviewLogRow } from '../../src/core/types';

const s = await makeSchedulers(DEFAULT_SETTINGS, { fuzz: false });
const NOW = new Date('2026-12-02T08:00:00.000Z');
const iso = NOW.toISOString();
const note = (id: string): Note => ({
  id,
  origin: 'notebook',
  chunk: `c-${id}`,
  meaningVi: 'x',
  examples: [],
  tags: [],
  status: 'new',
  leech: false,
  createdAt: iso,
  updatedAt: iso,
});
const card = (noteId: string, facet: CardRow['facet'] = 'recognize'): CardRow => {
  const mem = s[facet].newCard(NOW);
  return {
    id: mem.cardId,
    noteId,
    facet,
    mem,
    dueAt: mem.dueAt.toISOString(),
    retired: false,
    createdAt: iso,
    updatedAt: iso,
  };
};
const log = (c: CardRow): ReviewLogRow => {
  const out = s[c.facet].review(c.mem, 3, NOW);
  return {
    id: crypto.randomUUID(),
    cardId: c.id,
    noteId: c.noteId,
    facet: c.facet,
    reviewedAt: iso,
    rating: 3,
    auto: true,
    durationMs: 1,
    hints: 0,
    revlog: out.revlog,
    createdAt: iso,
  };
};

describe('Kiểm tra toàn vẹn (docs/08 GĐ 6)', () => {
  it('dữ liệu lành: không có vấn đề', () => {
    const n = note('n1');
    const c = card('n1');
    expect(checkIntegrity({ notes: [n], cards: [c], reviewLogs: [log(c)] })).toEqual([]);
  });
  it('phát hiện thẻ mồ côi, dueAt lệch, log mồ côi, log lệch thẻ, trùng kỹ năng, note không còn thẻ', () => {
    const n1 = note('n1');
    const n2 = note('n2');
    const good = card('n1');
    const orphan = card('ghost');
    const badDue = { ...card('n1', 'cloze'), dueAt: '2030-01-01T00:00:00.000Z' };
    const dup = card('n1', 'cloze');
    const lost = { ...log(good), cardId: crypto.randomUUID() };
    const mismatch = { ...log(good), noteId: 'n2' };
    const issues = checkIntegrity({
      notes: [n1, n2],
      cards: [good, orphan, badDue, dup],
      reviewLogs: [lost, mismatch],
    });
    expect(issues.map((i) => i.kind).sort()).toEqual(
      ['bad-due', 'duplicate-facet', 'log-mismatch', 'note-without-card', 'orphan-card', 'orphan-log'].sort(),
    );
  });
  it('thẻ và note đã xoá mềm không tính là trùng kỹ năng / note thiếu thẻ', () => {
    const n = { ...note('n1'), deletedAt: iso };
    const a = { ...card('n1'), deletedAt: iso };
    const b = { ...card('n1'), deletedAt: iso };
    expect(checkIntegrity({ notes: [n], cards: [a, b], reviewLogs: [] })).toEqual([]);
  });
});
