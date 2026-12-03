// Kiểu dữ liệu dùng chung của ChunkUp (docs/02 mục 4).
// File này CHỈ có kiểu, không có code chạy. Phần kiểm tra lúc chạy nằm ở `schemas.ts`;
// tests/core/schemas.test.ts ép hai file phải khớp nhau ngay lúc typecheck.

// ---------------------------------------------------------------------------
// Từ vựng chung
// ---------------------------------------------------------------------------

/** 3 kỹ năng = 4 tầng (docs/01 mục 2, docs/03 mục 2) */
export type Facet = 'recognize' | 'cloze' | 'produce';
export type ChunkType = 'pattern' | 'collocation' | 'phrasal' | 'fixed' | 'frame';
export type Pack = 'A' | 'B' | 'C';
export type Pos = 'verb' | 'noun' | 'adjective' | 'adverb' | 'preposition' | 'phrase';
export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
export type Topic = 'daily' | 'office' | 'academic' | 'travel' | 'general';
export type VariationLabel =
  | 'phủ định'
  | 'quá khứ'
  | 'tương lai'
  | 'câu hỏi'
  | 'bị động'
  | 'chủ ngữ khác'
  | 'hiện tại hoàn thành'
  | 'rút gọn';
export type NoteStatus = 'new' | 'learning' | 'mastered' | 'suspended';

/**
 * Thời điểm dạng chuỗi ISO, giờ UTC, đủ mili giây: "2026-12-02T08:00:00.000Z".
 * Phải đúng MỘT dạng này vì IndexedDB so sánh `dueAt` theo thứ tự chuỗi:
 * lẫn "+07:00" hay thiếu mili giây là sắp sai thứ tự đến hạn.
 */
export type IsoTimestamp = string;

// ---------------------------------------------------------------------------
// Thư viện (nội dung tĩnh, đúng data/schema/chunk.schema.json)
// ---------------------------------------------------------------------------

export interface LibraryExample {
  en: string;
  vi: string;
  chunked?: string;
}

export interface Variation {
  label: VariationLabel;
  en: string;
  vi: string;
}

export interface Contrast {
  chunk: string;
  meaning_vi: string;
  meaning_en?: string;
  example: LibraryExample;
  note_vi?: string;
}

export interface CommonError {
  wrong: string;
  right: string;
  note_vi?: string;
}

export interface LibraryChunk {
  id: string;
  type: ChunkType;
  pack: Pack;
  // tầng 1
  headword: string;
  pos: Pos;
  ipa?: string;
  meaning_vi: string;
  /** Định nghĩa tiếng Anh tự viết (chế độ English) */
  meaning_en?: string;
  // tầng 2–3
  chunk: string;
  pattern: string;
  meaning_vi_chunk: string;
  meaning_en_chunk?: string;
  pattern_en?: string;
  // tầng 4
  examples: LibraryExample[];
  variations: Variation[];
  contrast?: Contrast[];
  common_errors?: CommonError[];
  notes_vi?: string;
  match: string[];
  level: Level;
  topics: Topic[];
  freq_rank?: number;
  reviewed: boolean;
}

// ---------------------------------------------------------------------------
// Dữ liệu học của người dùng
// ---------------------------------------------------------------------------

/** Câu ví dụ của một note: thêm nguồn gốc so với câu thư viện */
export interface Example extends LibraryExample {
  origin?: 'library' | 'web' | 'user';
}

export interface NoteSource {
  url: string;
  title: string;
  sentence: string;
}

/** Một "mục học" của người dùng — từ thư viện hoặc từ sổ tay */
export interface Note {
  id: string;
  origin: 'library' | 'notebook';
  /** Bắt buộc khi origin = 'library' */
  libraryId?: string;
  chunk: string;
  pattern?: string;
  meaningVi: string;
  /** Nghĩa tiếng Anh (chế độ English) */
  meaningEn?: string;
  /** Gồm câu gốc từ web + câu tự viết */
  examples: Example[];
  source?: NoteSource;
  tags: string[];
  status: NoteStatus;
  leech: boolean;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
  deletedAt?: IsoTimestamp;
}

/**
 * Thẻ của ts-fsrs 6 (mô hình FSRS-6). Ngày ở đây là `Date` chứ không phải chuỗi,
 * vì `review()` từ chối thẻ có ngày dạng chuỗi. IndexedDB giữ nguyên được `Date`;
 * chỉ khi đi qua JSON mới thành chuỗi, và `fsrsCardSchema` đổi lại khi nhập.
 */
export interface FsrsCard {
  cardId: string;
  stability: number;
  difficulty: number;
  /** 0 New · 1 Learning · 2 Review · 3 Relearning */
  state: 0 | 1 | 2 | 3;
  scheduleStatus: 'new' | 'learning' | 'review';
  dueAt: Date;
  lastReviewAt: Date | null;
  reps: number;
  lapses: number;
  scheduledDays: number;
  learningStep: number;
}

/** Nhật ký gốc của ts-fsrs: trạng thái thẻ TRƯỚC khi ôn + điểm + thời điểm ôn */
export interface FsrsRevlog {
  cardId: string;
  stability: number;
  difficulty: number;
  state: 0 | 1 | 2 | 3;
  scheduleStatus: 'new' | 'learning' | 'review';
  dueAt: Date;
  lastReviewAt: Date | null;
  reviewTime: Date;
  rating: 1 | 2 | 3 | 4;
  scheduledDays: number;
  learningStep: number;
}

/** Một kỹ năng của một note, mang trạng thái FSRS */
export interface CardRow {
  /** = mem.cardId */
  id: string;
  noteId: string;
  facet: Facet;
  mem: FsrsCard;
  /** = mem.dueAt, chép ra ngoài để đánh index */
  dueAt: IsoTimestamp;
  /** Nghỉ vì đã có kỹ năng cao hơn hoặc đã "nhớ như in" */
  retired: boolean;
  lastExampleIdx?: number;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
  deletedAt?: IsoTimestamp;
}

/**
 * Nhật ký ôn: CHỈ THÊM, không sửa/xoá. Vì vậy chỉ có `createdAt`;
 * `updatedAt`/`deletedAt` vô nghĩa với bản ghi không bao giờ đổi.
 */
export interface ReviewLogRow {
  id: string;
  cardId: string;
  noteId: string;
  facet: Facet;
  reviewedAt: IsoTimestamp;
  /** Again · Hard · Good · Easy */
  rating: 1 | 2 | 3 | 4;
  /** true: app tự chấm · false: người dùng sửa điểm */
  auto: boolean;
  durationMs: number;
  hints: number;
  answer?: string;
  correct?: boolean;
  exampleIdx?: number;
  /** Giữ nguyên để tối ưu tham số sau này (docs/03 mục 9) */
  revlog: FsrsRevlog;
  createdAt: IsoTimestamp;
}

export interface VoiceSettings {
  /** Rỗng = chưa chọn, app tự lấy giọng Natural tiếng Anh */
  name: string;
  /** slow: từng cụm, có nghỉ · linked: cả câu, nối âm như người bản xứ (docs/06 mục 1) */
  mode: 'slow' | 'linked';
}

export interface Settings {
  model: 'FSRS-6' | 'FSRS-7';
  retention: Record<Facet, number>;
  /** Bộ w FSRS-6 tối ưu từ log riêng (GĐ 11a); không có/null = tham số chuẩn */
  fsrsWeights?: number[] | null;
  /** Linh vật hiển thị trong app; mặc định cú */
  mascot?: 'owl' | 'fox' | 'cat' | 'panda' | 'penguin' | 'bunny';
  dailyBudgetMin: number;
  newCap: number;
  dayStartsAtHour: number;
  /** Dạng "HH:mm", tối đa 2: [nhắc chính, nhắc cứu] */
  goldenHours: string[];
  retireOnMastery: boolean;
  /** null = không kiểm tra lại */
  recheckBelowR: number | null;
  voice: VoiceSettings;
  sounds: { enabled: boolean; volume: number };
  /** free = Google Dịch không cần key (như DDict), dự phòng MyMemory */
  translator: 'free' | 'azure' | 'libraryOnly' | 'ai';
  /** Chủ đề ưu tiên khi chọn cụm mới (docs/04 mục 6); rỗng = không ưu tiên */
  preferredTopics: Topic[];
}
