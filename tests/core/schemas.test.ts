import { DefaultScheduler, Rating } from 'ts-fsrs';
import { beforeAll, describe, expect, expectTypeOf, it } from 'vitest';
import { z } from 'zod';
import chunkJsonSchema from '../../data/schema/chunk.schema.json';
import seed from '../../data/seed/starter-sample.json';
import {
  cardRowSchema,
  type facetSchema,
  fsrsCardSchema,
  type fsrsRevlogSchema,
  libraryChunkSchema,
  noteSchema,
  reviewLogRowSchema,
  settingsSchema,
} from '../../src/core/schemas';
import type {
  CardRow,
  Facet,
  FsrsCard,
  FsrsRevlog,
  LibraryChunk,
  Note,
  ReviewLogRow,
  Settings,
} from '../../src/core/types';

const NOW = new Date('2026-12-02T08:00:00.000Z');
const NOTE_ID = '3b241101-e2bb-4255-8caf-4136c566a962';
const LOG_ID = '9c858901-8a57-4791-81fe-4c455b099bc9';

/** Giả lập một vòng xuất → nhập file sao lưu */
const viaJson = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

describe('Kiểu trong types.ts khớp schema (kiểm lúc typecheck)', () => {
  it('output của từng schema đúng bằng kiểu khai báo', () => {
    expectTypeOf<z.output<typeof facetSchema>>().toEqualTypeOf<Facet>();
    expectTypeOf<z.output<typeof libraryChunkSchema>>().toEqualTypeOf<LibraryChunk>();
    expectTypeOf<z.output<typeof noteSchema>>().toEqualTypeOf<Note>();
    expectTypeOf<z.output<typeof fsrsCardSchema>>().toEqualTypeOf<FsrsCard>();
    expectTypeOf<z.output<typeof fsrsRevlogSchema>>().toEqualTypeOf<FsrsRevlog>();
    expectTypeOf<z.output<typeof cardRowSchema>>().toEqualTypeOf<CardRow>();
    expectTypeOf<z.output<typeof reviewLogRowSchema>>().toEqualTypeOf<ReviewLogRow>();
    expectTypeOf<z.output<typeof settingsSchema>>().toEqualTypeOf<Settings>();
  });
});

describe('Thư viện — 17 cụm mẫu', () => {
  it.each(seed.map((entry) => ({ id: entry.id, entry })))('$id hợp lệ và không bị đổi nội dung', ({ entry }) => {
    expect(libraryChunkSchema.parse(entry)).toEqual(entry);
  });

  const good = seed[0] as Record<string, unknown>;
  it.each([
    ['thiếu chunk', { chunk: undefined }],
    ['id không phải kebab-case', { id: 'Allow_SB' }],
    ['chỉ 2 câu ví dụ', { examples: (good.examples as unknown[]).slice(0, 2) }],
    ['level lạ', { level: 'C2' }],
    ['topics trùng', { topics: ['daily', 'daily'] }],
    ['topics rỗng', { topics: [] }],
    ['trường lạ', { extra: 1 }],
    ['ipa thiếu dấu /', { ipa: 'əˈlaʊ' }],
    ['freq_rank lẻ', { freq_rank: 1.5 }],
  ])('từ chối: %s', (_name, patch) => {
    expect(libraryChunkSchema.safeParse({ ...good, ...patch }).success).toBe(false);
  });
});

describe('zod và data/schema/chunk.schema.json nói cùng một luật', () => {
  // Đưa hai JSON Schema về cùng dạng: thay $ref, bỏ chú thích, sắp xếp thứ tự không quan trọng
  type Node = { [key: string]: unknown };
  const isNode = (v: unknown): v is Node => typeof v === 'object' && v !== null && !Array.isArray(v);
  const defs = chunkJsonSchema.$defs as Record<string, unknown>;

  function normalize(value: unknown): unknown {
    if (!isNode(value)) return value;
    if (typeof value.$ref === 'string') return normalize(defs[value.$ref.replace('#/$defs/', '')]);
    const out: Node = {};
    for (const [key, v] of Object.entries(value)) {
      // title/description là chú thích; uniqueItems zod viết bằng refine (đã test ở trên)
      if (['$schema', '$id', '$defs', 'title', 'description', 'uniqueItems'].includes(key)) continue;
      // zod tự thêm cận trên an toàn cho số nguyên
      if (key === 'maximum' && v === Number.MAX_SAFE_INTEGER) continue;
      // enum đã hàm ý kiểu chuỗi nên `type` là thừa
      if (key === 'type' && 'enum' in value) continue;
      // pattern giống nghĩa nhưng khác cách escape dấu "/" → so bằng RegExp.source
      if (key === 'pattern' && typeof v === 'string') out.pattern = new RegExp(v).source;
      else if (key === 'properties' && isNode(v)) {
        out.properties = Object.fromEntries(Object.entries(v).map(([k, p]) => [k, normalize(p)]));
      } else if ((key === 'required' || key === 'enum') && Array.isArray(v)) out[key] = [...v].sort();
      else out[key] = normalize(v);
    }
    return out;
  }

  it('cùng trường, cùng bắt buộc, cùng enum, cùng giới hạn', () => {
    const fromZod = normalize(z.toJSONSchema(libraryChunkSchema, { io: 'input' }));
    expect(fromZod).toEqual(normalize(chunkJsonSchema));
  });
});

describe('Thẻ và log thật của ts-fsrs đi qua JSON', () => {
  let scheduler: Awaited<ReturnType<typeof DefaultScheduler<'FSRS-6'>>>;
  beforeAll(async () => {
    scheduler = await DefaultScheduler({
      version: 'FSRS-6',
      enableFuzz: false,
      enableShortTerm: true,
      desiredRetention: 0.85,
      learningSteps: ['1m', '10m'],
      relearningSteps: ['10m'],
    });
  });

  const makeRow = (mem: { cardId: string | number; dueAt: Date }) => ({
    id: mem.cardId,
    noteId: NOTE_ID,
    facet: 'recognize',
    mem,
    dueAt: mem.dueAt.toISOString(),
    retired: false,
    createdAt: NOW.toISOString(),
    updatedAt: NOW.toISOString(),
  });
  const makeLog = (revlog: { cardId: string | number; rating: number; reviewTime: Date }) => ({
    id: LOG_ID,
    cardId: revlog.cardId,
    noteId: NOTE_ID,
    facet: 'recognize',
    reviewedAt: revlog.reviewTime.toISOString(),
    rating: revlog.rating,
    auto: true,
    durationMs: 4200,
    hints: 0,
    revlog,
    createdAt: revlog.reviewTime.toISOString(),
  });

  it('vì sao cần schema: ts-fsrs từ chối thẻ có ngày dạng chuỗi', () => {
    const raw = viaJson(scheduler.newCard({ now: NOW })) as FsrsCard;
    expect(() => scheduler.review({ card: raw, grade: Rating.Good, now: NOW })).toThrow(/valid Date/);
  });

  it('chuỗi Good → Good → Again: mỗi bước xuất/nhập JSON mà lịch ôn không lệch', () => {
    let direct = scheduler.newCard({ now: NOW });
    let restored: FsrsCard = fsrsCardSchema.parse(viaJson(direct));
    expect(restored).toEqual(direct);

    let now = NOW;
    for (const grade of [Rating.Good, Rating.Good, Rating.Again] as const) {
      const a = scheduler.review({ card: direct, grade, now });
      const b = scheduler.review({ card: restored, grade, now });
      expect(b.card).toEqual(a.card);

      expect(reviewLogRowSchema.parse(viaJson(makeLog(b.revlog))).revlog).toEqual(a.revlog);
      direct = a.card;
      restored = cardRowSchema.parse(viaJson(makeRow(b.card))).mem;
      expect(restored).toEqual(direct);
      now = direct.dueAt;
    }
    // 2 lần Good rồi 1 lần quên: đang học lại
    expect(restored).toMatchObject({ reps: 3, lapses: 1, state: 3 });
  });

  it('đọc thẳng từ IndexedDB (ngày là Date) cũng nhận', () => {
    const card = scheduler.newCard({ now: NOW });
    expect(cardRowSchema.parse(makeRow(card)).mem.dueAt).toBeInstanceOf(Date);
  });

  it('lastReviewAt = null giữ nguyên null, không thành năm 1970', () => {
    expect(fsrsCardSchema.parse(viaJson(scheduler.newCard({ now: NOW }))).lastReviewAt).toBeNull();
  });

  it.each([
    ['null', null],
    ['số', 0],
    ['chỉ có ngày', '2026-12-02'],
    ['chữ linh tinh', 'mai'],
  ])('từ chối mem.dueAt hỏng: %s', (_name, dueAt) => {
    // dueAt hỏng mà lọt thành 1/1/1970 thì thẻ sẽ đến hạn mãi mãi
    const card = scheduler.newCard({ now: NOW });
    expect(fsrsCardSchema.safeParse({ ...card, dueAt }).success).toBe(false);
  });

  it('từ chối thẻ có dueAt hoặc id lệch với mem', () => {
    const row = makeRow(scheduler.newCard({ now: NOW }));
    expect(cardRowSchema.safeParse({ ...row, dueAt: '2027-01-01T00:00:00.000Z' }).success).toBe(false);
    expect(cardRowSchema.safeParse({ ...row, id: LOG_ID }).success).toBe(false);
  });

  it('từ chối thẻ thiếu createdAt hoặc mem có trường lạ', () => {
    const row = makeRow(scheduler.newCard({ now: NOW }));
    expect(cardRowSchema.safeParse({ ...row, createdAt: undefined }).success).toBe(false);
    expect(cardRowSchema.safeParse({ ...row, mem: { ...row.mem, moi: 1 } }).success).toBe(false);
  });

  it('từ chối log lệch điểm/thời điểm với revlog, hoặc có updatedAt (log không bao giờ sửa)', () => {
    const { revlog } = scheduler.review({ card: scheduler.newCard({ now: NOW }), grade: Rating.Good, now: NOW });
    const log = makeLog(revlog);
    expect(reviewLogRowSchema.safeParse(log).success).toBe(true);
    expect(reviewLogRowSchema.safeParse({ ...log, rating: 1 }).success).toBe(false);
    expect(reviewLogRowSchema.safeParse({ ...log, reviewedAt: '2026-12-02T09:00:00.000Z' }).success).toBe(false);
    expect(reviewLogRowSchema.safeParse({ ...log, updatedAt: log.createdAt }).success).toBe(false);
  });
});

describe('Note', () => {
  const note: Note = {
    id: NOTE_ID,
    origin: 'notebook',
    chunk: 'make an adjustment to something',
    meaningVi: 'điều chỉnh cái gì',
    examples: [{ en: 'We made some adjustments.', vi: '', origin: 'web' }],
    source: { url: 'https://example.com', title: 'Ví dụ', sentence: 'We made some adjustments.' },
    tags: [],
    status: 'new',
    leech: false,
    createdAt: NOW.toISOString(),
    updatedAt: NOW.toISOString(),
  };

  it('nhận cụm sổ tay chưa kịp dịch câu', () => {
    expect(noteSchema.parse(viaJson(note))).toEqual(note);
  });

  it('note từ thư viện bắt buộc có libraryId', () => {
    expect(noteSchema.safeParse({ ...note, origin: 'library' }).success).toBe(false);
    expect(noteSchema.safeParse({ ...note, origin: 'library', libraryId: 'allow-sb-to-v' }).success).toBe(true);
  });

  it.each([
    ['giờ địa phương +07:00', '2026-12-02T15:00:00.000+07:00'],
    ['thiếu mili giây', '2026-12-02T08:00:00Z'],
    ['chỉ có ngày', '2026-12-02'],
  ])('từ chối thời điểm sai dạng: %s', (_name, createdAt) => {
    expect(noteSchema.safeParse({ ...note, createdAt }).success).toBe(false);
  });
});

describe('Settings', () => {
  // Giá trị lấy từ docs/02 mục 4, TIEN-DO.md và docs/06
  const settings: Settings = {
    model: 'FSRS-6',
    retention: { recognize: 0.85, cloze: 0.85, produce: 0.9 },
    dailyBudgetMin: 30,
    newCap: 10,
    dayStartsAtHour: 4,
    goldenHours: ['19:30', '21:30'],
    retireOnMastery: true,
    recheckBelowR: 0.8,
    voice: { name: '', mode: 'slow' },
    sounds: { enabled: true, volume: 0.4 },
    translator: 'libraryOnly',
    preferredTopics: [],
  };

  it('nhận bộ giá trị đã chốt, và recheckBelowR = null', () => {
    expect(settingsSchema.parse(settings)).toEqual(settings);
    expect(settingsSchema.safeParse({ ...settings, recheckBelowR: null }).success).toBe(true);
  });

  it.each([
    ['độ nhớ = 1', { retention: { ...settings.retention, produce: 1 } }],
    ['độ nhớ ghi theo %', { retention: { ...settings.retention, produce: 90 } }],
    ['giờ vàng 24:00', { goldenHours: ['24:00'] }],
    ['quá 2 giờ nhắc', { goldenHours: ['07:30', '12:30', '21:00'] }],
    ['giờ bắt đầu ngày = 24', { dayStartsAtHour: 24 }],
    ['chế độ đọc lạ', { voice: { name: '', mode: 'fast' } }],
    ['mã nguồn dịch lạ', { translator: 'google' }],
  ])('từ chối: %s', (_name, patch) => {
    expect(settingsSchema.safeParse({ ...settings, ...patch }).success).toBe(false);
  });
});
