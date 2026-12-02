// Cầu nối giữa phiên ôn tập (giao diện) và DB: nạp hàng đợi hôm nay, ghi kết quả từng lượt ôn.
// Mọi ghi đều đi qua repositories; logic quyết định nằm ở src/core (thuần, đã test riêng).
import { DEFAULT_MEDIAN_MS, medianMs } from '../core/grading';
import { chunkMeaning, type Lang } from '../core/lang';
import { contrastPairs, orderNewChunks } from '../core/library/roadmap';
import { buildDailyQueue, type DailyQueue, type QueueCard, studyDay } from '../core/queue';
import { makeSchedulers, type Rating, type Schedulers } from '../core/scheduler';
import { type Level, levelOf, planLadder } from '../core/scheduler/ladder';
import {
  type ChunkKey,
  crossedLeechMark,
  diagnoseLeech,
  type LeechDiagnosis,
  type LeechStage,
} from '../core/scheduler/leech';
import { contentFromLibrary, contentFromNote, type DistractorSource, type StudyContent } from '../core/session/prompt';
import { MAX_FAILS_PER_DAY } from '../core/session/requeue';
import type { CardRow, Facet, FsrsCard, LibraryChunk, Note, Settings } from '../core/types';
import type { ChunkUpDB } from './db';
import { makeRepos } from './repositories';

const FACETS: Facet[] = ['recognize', 'cloze', 'produce'];

export interface SessionData {
  settings: Settings;
  schedulers: Schedulers;
  queue: DailyQueue;
  /** Nội dung theo khoá: noteId hoặc libraryId (cụm thư viện chưa học) */
  contents: Map<string, StudyContent>;
  /** lastExampleIdx của từng thẻ (cardId) */
  lastExample: Map<string, number | undefined>;
  distractorPool: DistractorSource[];
  msPerReview: Record<Facet, number>;
  /** Trạng thái FSRS hiện tại của từng thẻ (để chấm Easy chỉ khi thẻ đã bền) */
  memOf: Map<string, FsrsCard>;
  /** Số lần trả lời sai hôm nay của từng thẻ (giới hạn 3 lần/ngày, đề xuất #4) */
  failsToday: Map<string, number>;
}

export async function loadSession(
  db: ChunkUpDB,
  now: Date,
  opts: { fuzz?: boolean; lang?: Lang } = {},
): Promise<SessionData> {
  const lang = opts.lang ?? 'vi';
  const repos = makeRepos(db);
  const settings = await repos.settingsRepo.get();
  const schedulers = await makeSchedulers(settings, { fuzz: opts.fuzz ?? true });
  const day = studyDay(now, settings.dayStartsAtHour);

  const [notes, library, cards, todayLogs] = await Promise.all([
    repos.notesRepo.list(),
    repos.libraryRepo.list(),
    db.cards.filter((c) => !c.deletedAt).toArray(),
    repos.logsRepo.listBetween(day.start, day.end),
  ]);
  const libById = new Map(library.map((c) => [c.id, c]));
  const noteById = new Map(notes.map((n) => [n.id, n]));
  const contents = new Map<string, StudyContent>();
  for (const n of notes) {
    if (n.status === 'suspended') continue;
    contents.set(n.id, contentFromNote(n, n.libraryId ? libById.get(n.libraryId) : undefined, lang));
  }

  const msPerReview = Object.fromEntries(
    await Promise.all(FACETS.map(async (f) => [f, medianMs(f, await repos.logsRepo.recentCorrectMs(f))] as const)),
  ) as Record<Facet, number>;

  // Thẻ đã sai đủ 3 lần hôm nay thì để mai (đề xuất #4), kể cả khi mở phiên mới trong ngày
  const failsToday = new Map<string, number>();
  for (const l of todayLogs) if (l.rating === 1) failsToday.set(l.cardId, (failsToday.get(l.cardId) ?? 0) + 1);
  const live = cards.filter(
    (c) => !c.retired && contents.has(c.noteId) && (failsToday.get(c.id) ?? 0) < MAX_FAILS_PER_DAY,
  );
  const queueCards: QueueCard[] = live.map((c) => {
    const n = noteById.get(c.noteId);
    return {
      cardId: c.id,
      noteId: c.noteId,
      facet: c.facet,
      mem: c.mem,
      topics: contents.get(c.noteId)?.topics ?? [],
      origin: n?.origin ?? 'library',
    };
  });

  const usedLibrary = new Set(notes.map((n) => n.libraryId).filter((x): x is string => !!x));
  // Cả note đã xoá mềm cũng tính là "đã dùng" để không giới thiệu lại cụm người học đã bỏ
  for (const n of await db.notes.toArray()) if (n.libraryId) usedLibrary.add(n.libraryId);
  // Cụm đánh dấu "đã biết" ở màn Thư viện thì không giới thiệu như cụm mới
  for (const id of await repos.libraryRepo.known()) usedLibrary.add(id);
  // Lộ trình cụm mới (docs/04 mục 6): chủ đề ưu tiên trước, gói A trước, theo tần suất
  const candidates = orderNewChunks(
    library.filter((c) => !usedLibrary.has(c.id)),
    settings.preferredTopics,
  ).map((c) => ({ libraryId: c.id, topics: c.topics }));
  for (const c of library) if (!usedLibrary.has(c.id)) contents.set(c.id, contentFromLibrary(c, lang));

  const queue = buildDailyQueue({
    now,
    settings,
    cards: queueCards,
    retrievability: (f, mem, at) => schedulers[f].retrievability(mem, at),
    msPerReview,
    libraryCandidates: candidates,
    reviewedTodayNoteIds: new Set(todayLogs.map((l) => l.noteId)),
    // Lượt ôn đầu tiên của một thẻ recognize (trạng thái New) = một cụm mới đã học hôm nay
    newIntroducedToday: todayLogs.filter((l) => l.facet === 'recognize' && l.revlog.state === 0).length,
    // Hai cụm nằm trong `contrast` của nhau không được giới thiệu cùng ngày
    confusedPairs: contrastPairs(library),
  });

  return {
    settings,
    schedulers,
    queue,
    contents,
    lastExample: new Map(cards.map((c) => [c.id, c.lastExampleIdx])),
    distractorPool: library.map((c) => ({ meaningVi: chunkMeaning(c, lang), topics: c.topics, level: c.level })),
    msPerReview,
    memOf: new Map(cards.map((c) => [c.id, c.mem])),
    failsToday,
  };
}

/** Cụm thư viện lần đầu học: tạo note + thẻ recognize. Trả cardId để ôn ngay. */
export async function introduceLibraryChunk(db: ChunkUpDB, lib: LibraryChunk, s: Schedulers, now: Date) {
  const repos = makeRepos(db);
  const existing = await repos.notesRepo.findByLibraryId(lib.id);
  if (existing) {
    const [card] = await repos.cardsRepo.listByNote(existing.id);
    if (card) return { note: existing, card };
  }
  return repos.notesRepo.create(
    {
      origin: 'library',
      libraryId: lib.id,
      chunk: lib.chunk,
      pattern: lib.pattern,
      meaningVi: lib.meaning_vi_chunk,
      examples: [],
      tags: lib.topics,
      status: 'new',
      leech: false,
    },
    s.recognize.newCard(now),
    now,
  );
}

export interface ReviewResult {
  card: CardRow;
  levelBefore: Level;
  levelAfter: Level;
  unlocked: Facet[];
  leech: LeechStage | null;
  /** Có khi cụm VỪA thành cứng đầu: nguyên nhân để chữa đúng một việc (đề xuất #6) */
  diagnosis: LeechDiagnosis | null;
}

export interface CommitInput {
  cardId: string;
  rating: Rating;
  auto: boolean;
  durationMs: number;
  hints: number;
  answer?: string;
  correct?: boolean;
  exampleIdx?: number;
  /** Mẫu match của cụm này và các cụm khác đang học — để chẩn đoán nhầm cụm */
  confusion?: { own: ChunkKey; others: ChunkKey[] };
}

/** Ghi một lượt ôn rồi áp thang kỹ năng (mở khoá / nghỉ / kiểm tra lại) và cờ cụm cứng đầu */
export async function commitReview(
  db: ChunkUpDB,
  s: Schedulers,
  settings: Settings,
  input: CommitInput,
  now: Date,
): Promise<ReviewResult> {
  const repos = makeRepos(db);
  const before = await repos.cardsRepo.get(input.cardId);
  if (!before) throw new Error(`Không có thẻ ${input.cardId}`);
  const noteCards = async () => repos.cardsRepo.listByNote(before.noteId);
  const produceRatings = async (cards: CardRow[]) => {
    const p = cards.find((c) => c.facet === 'produce');
    return p ? (await repos.logsRepo.listByCard(p.id)).map((l) => l.rating) : [];
  };
  const ladderCards = (cards: CardRow[]) => cards.map((c) => ({ facet: c.facet, mem: c.mem, retired: c.retired }));

  const cardsBefore = await noteCards();
  const levelBefore = levelOf(ladderCards(cardsBefore), await produceRatings(cardsBefore));

  const out = s[before.facet].review(before.mem, input.rating, now);
  const { card } = await repos.logsRepo.recordReview(
    {
      cardId: input.cardId,
      nextMem: out.card,
      revlog: out.revlog,
      auto: input.auto,
      durationMs: Math.max(0, Math.round(input.durationMs)),
      hints: input.hints,
      answer: input.answer,
      correct: input.correct,
      exampleIdx: input.exampleIdx,
    },
    now,
  );

  const cards = await noteCards();
  const ratings = await produceRatings(cards);
  const produce = cards.find((c) => c.facet === 'produce');
  const plan = planLadder({
    cards: ladderCards(cards),
    produceRatings: ratings,
    settings,
    produceR: produce ? s.produce.retrievability(produce.mem, now) : 0,
  });
  for (const f of plan.unlock) await repos.cardsRepo.add(before.noteId, f, s[f].newCard(now), now);
  for (const f of plan.retire) {
    const c = cards.find((x) => x.facet === f);
    if (c) await repos.cardsRepo.setRetired(c.id, true, now);
  }
  for (const f of plan.unretire) {
    const c = cards.find((x) => x.facet === f);
    if (c) await repos.cardsRepo.setRetired(c.id, false, now);
  }

  const leech = crossedLeechMark(before.mem, card.mem);
  const note = await repos.notesRepo.get(before.noteId);
  if (note) {
    const status: Note['status'] = plan.mastered ? 'mastered' : 'learning';
    const nextLeech = note.leech || leech !== null;
    if (note.status !== status || note.leech !== nextLeech) {
      await repos.notesRepo.update(note.id, { status, leech: nextLeech }, now);
    }
  }
  const finalCards = await noteCards();
  let diagnosis: LeechDiagnosis | null = null;
  if (leech === 'leech') {
    const logs = (await Promise.all(finalCards.map((c) => repos.logsRepo.listByCard(c.id)))).flat();
    const own = input.confusion?.own ?? { key: before.noteId, patterns: [] };
    const cloze = finalCards.find((c) => c.facet === 'cloze');
    diagnosis = diagnoseLeech(logs, own, input.confusion?.others ?? [], cloze?.mem.reps ? cloze.mem.stability : 0);
  }
  return {
    card,
    levelBefore,
    levelAfter: levelOf(ladderCards(finalCards), ratings),
    unlocked: plan.unlock,
    leech,
    diagnosis,
  };
}

export { DEFAULT_MEDIAN_MS };
