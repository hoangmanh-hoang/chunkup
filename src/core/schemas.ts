// Kiểm tra dữ liệu lúc chạy bằng zod, tương ứng 1–1 với `types.ts`.
// Dùng ở các cửa vào không tin được: nạp seed/thư viện, nhập JSON sao lưu.
import { z } from 'zod';

// CSP của extension MV3 cấm `new Function`. Không tắt thì zod vẫn chạy,
// nhưng mỗi lần mở trang Edge lại báo một vi phạm CSP trong console.
z.config({ jitless: true });

// ---------------------------------------------------------------------------
// Từ vựng chung
// ---------------------------------------------------------------------------

export const facetSchema = z.enum(['recognize', 'cloze', 'produce']);
const uuid = z.uuid();
/** Chỉ nhận dạng UTC đủ mili giây (lý do: xem IsoTimestamp trong types.ts) */
const isoTimestamp = z.iso.datetime({ precision: 3 });
const count = z.number().int().nonnegative();
/** Xác suất nằm hẳn trong (0, 1): r = 0 hay 1 làm khoảng ôn vô hạn hoặc bằng 0 */
const probability = z.number().gt(0).lt(1);

/**
 * Nhận cả `Date` (đọc từ IndexedDB) lẫn chuỗi ISO (đọc từ JSON), luôn trả `Date`.
 * Không dùng z.coerce.date() vì nó biến null thành 1/1/1970 mà không báo lỗi.
 */
const dateOrIso = z.union([z.date(), isoTimestamp.transform((s) => new Date(s))]);

// Mọi object đều là strictObject: gặp trường lạ thì báo lỗi, thay vì âm thầm bỏ mất dữ liệu.

// ---------------------------------------------------------------------------
// Thư viện: phải khớp data/schema/chunk.schema.json (test so hai bên tự động)
// ---------------------------------------------------------------------------

const libraryExampleSchema = z.strictObject({
  en: z.string().min(6),
  vi: z.string().min(2),
  chunked: z.string().optional(),
});

export const libraryChunkSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  type: z.enum(['pattern', 'collocation', 'phrasal', 'fixed', 'frame']),
  pack: z.enum(['A', 'B', 'C']),
  headword: z.string().min(1),
  pos: z.enum(['verb', 'noun', 'adjective', 'adverb', 'preposition', 'phrase']),
  ipa: z
    .string()
    .regex(/^\/.+\/$/)
    .optional(),
  meaning_vi: z.string().min(1),
  // Định nghĩa tiếng Anh tự viết cho chế độ English (tools/dien_nghia_en.py)
  meaning_en: z.string().min(1).optional(),
  chunk: z.string().min(2),
  pattern: z.string().min(2),
  meaning_vi_chunk: z.string().min(1),
  meaning_en_chunk: z.string().min(1).optional(),
  /** Khung câu bản tiếng Anh, chỉ có khi `pattern` chứa ghi chú tiếng Việt */
  pattern_en: z.string().min(1).optional(),
  examples: z.array(libraryExampleSchema).min(3),
  variations: z
    .array(
      z.strictObject({
        label: z.enum([
          'phủ định',
          'quá khứ',
          'tương lai',
          'câu hỏi',
          'bị động',
          'chủ ngữ khác',
          'hiện tại hoàn thành',
          'rút gọn',
        ]),
        en: z.string().min(4),
        vi: z.string().min(2),
      }),
    )
    .min(2),
  contrast: z
    .array(
      z.strictObject({
        chunk: z.string(),
        meaning_vi: z.string(),
        meaning_en: z.string().optional(),
        example: libraryExampleSchema,
        note_vi: z.string().optional(),
      }),
    )
    .optional(),
  common_errors: z
    .array(z.strictObject({ wrong: z.string(), right: z.string(), note_vi: z.string().optional() }))
    .optional(),
  notes_vi: z.string().optional(),
  match: z.array(z.string().min(2)).min(1),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']),
  topics: z
    .array(z.enum(['daily', 'office', 'academic', 'travel', 'general']))
    .min(1)
    .refine((list) => new Set(list).size === list.length, 'topics bị trùng'),
  freq_rank: z.number().int().min(1).optional(),
  reviewed: z.boolean(),
});

// ---------------------------------------------------------------------------
// Dữ liệu học của người dùng
// ---------------------------------------------------------------------------

/** Câu người dùng tự lưu thì nới lỏng: có thể rất ngắn, hoặc chưa kịp dịch (vi rỗng) */
const exampleSchema = z.strictObject({
  en: z.string().min(1),
  vi: z.string(),
  chunked: z.string().optional(),
  origin: z.enum(['library', 'web', 'user']).optional(),
});

export const noteSchema = z
  .strictObject({
    id: uuid,
    origin: z.enum(['library', 'notebook']),
    libraryId: z.string().min(1).optional(),
    chunk: z.string().min(1),
    pattern: z.string().optional(),
    meaningVi: z.string(),
    // Nghĩa tiếng Anh (lưu khi đang ở chế độ English); không có thì dùng của thư viện
    meaningEn: z.string().optional(),
    examples: z.array(exampleSchema),
    source: z.strictObject({ url: z.string(), title: z.string(), sentence: z.string() }).optional(),
    tags: z.array(z.string()),
    status: z.enum(['new', 'learning', 'mastered', 'suspended']),
    leech: z.boolean(),
    createdAt: isoTimestamp,
    updatedAt: isoTimestamp,
    deletedAt: isoTimestamp.optional(),
  })
  .refine((n) => n.origin !== 'library' || n.libraryId !== undefined, {
    path: ['libraryId'],
    message: 'note từ thư viện phải có libraryId',
  });

// Phần trạng thái chung giữa card và revlog của ts-fsrs
const fsrsStateShape = {
  cardId: uuid,
  stability: z.number().nonnegative(),
  difficulty: z.number().min(0).max(10), // 0 = thẻ mới chưa ôn lần nào
  state: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  scheduleStatus: z.enum(['new', 'learning', 'review']),
  dueAt: dateOrIso,
  lastReviewAt: dateOrIso.nullable(),
  scheduledDays: count,
  learningStep: count,
};
const ratingSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);

export const fsrsCardSchema = z.strictObject({ ...fsrsStateShape, reps: count, lapses: count });
export const fsrsRevlogSchema = z.strictObject({ ...fsrsStateShape, reviewTime: dateOrIso, rating: ratingSchema });

export const cardRowSchema = z
  .strictObject({
    id: uuid,
    noteId: uuid,
    facet: facetSchema,
    mem: fsrsCardSchema,
    dueAt: isoTimestamp,
    retired: z.boolean(),
    lastExampleIdx: count.optional(),
    createdAt: isoTimestamp,
    updatedAt: isoTimestamp,
    deletedAt: isoTimestamp.optional(),
  })
  // Hai trường chép từ mem ra ngoài rất dễ bị quên cập nhật → chặn ngay tại đây
  .refine((c) => c.id === c.mem.cardId, { path: ['id'], message: 'id phải bằng mem.cardId' })
  .refine((c) => c.dueAt === c.mem.dueAt.toISOString(), { path: ['dueAt'], message: 'dueAt phải bằng mem.dueAt' });

export const reviewLogRowSchema = z
  .strictObject({
    id: uuid,
    cardId: uuid,
    noteId: uuid,
    facet: facetSchema,
    reviewedAt: isoTimestamp,
    rating: ratingSchema,
    auto: z.boolean(),
    durationMs: z.number().nonnegative(),
    hints: count,
    answer: z.string().optional(),
    correct: z.boolean().optional(),
    exampleIdx: count.optional(),
    revlog: fsrsRevlogSchema,
    createdAt: isoTimestamp,
  })
  .refine((l) => l.cardId === l.revlog.cardId, { path: ['cardId'], message: 'cardId phải bằng revlog.cardId' })
  .refine((l) => l.rating === l.revlog.rating, { path: ['rating'], message: 'rating phải bằng revlog.rating' })
  .refine((l) => l.reviewedAt === l.revlog.reviewTime.toISOString(), {
    path: ['reviewedAt'],
    message: 'reviewedAt phải bằng revlog.reviewTime',
  });

export const settingsSchema = z.strictObject({
  model: z.enum(['FSRS-6', 'FSRS-7']),
  retention: z.strictObject({ recognize: probability, cloze: probability, produce: probability }),
  // Bộ w FSRS-6 tối ưu từ log riêng (GĐ 11a); không có = tham số chuẩn
  fsrsWeights: z.array(z.number()).length(21).nullable().optional(),
  // Linh vật chủ dự án chọn (chỉ là giao diện)
  mascot: z.enum(['owl', 'fox', 'cat', 'panda', 'penguin', 'bunny']).optional(),
  dailyBudgetMin: z.number().positive(),
  newCap: count,
  dayStartsAtHour: z.number().int().min(0).max(23),
  // Tối đa 2: nhắc chính + nhắc cứu (docs/03 mục 8)
  goldenHours: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)).max(2),
  retireOnMastery: z.boolean(),
  recheckBelowR: probability.nullable(),
  voice: z.strictObject({
    name: z.string(),
    mode: z.enum(['slow', 'linked']),
  }),
  sounds: z.strictObject({ enabled: z.boolean(), volume: z.number().min(0).max(1) }),
  translator: z.enum(['free', 'azure', 'libraryOnly', 'ai']),
  preferredTopics: z.array(z.enum(['daily', 'office', 'academic', 'travel', 'general'])),
});
