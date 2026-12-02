import { Dexie, type Table } from 'dexie';
import type { CardRow, IsoTimestamp, LibraryChunk, Note, ReviewLogRow } from '../core/types';

/** Kết quả tra từ/dịch (dùng từ GĐ 8) */
export interface CacheRow {
  key: string;
  kind: string;
  value: unknown;
  createdAt: IsoTimestamp;
}

export interface SettingRow {
  key: string;
  value: unknown;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

/** Kết quả nhại theo (GĐ 9): mỗi câu một dòng, chỉ giữ điểm + bản ghi gần nhất (docs/06 mục 6) */
export interface ShadowRow {
  id: string;
  /** Câu đã chuẩn hoá (chữ thường, bỏ dấu câu) — khoá để tìm lại */
  sentenceKey: string;
  sentence: string;
  lastScore: number;
  bestScore: number;
  attempts: number;
  /** Lời nhận dạng được ở lượt gần nhất */
  transcript: string;
  /** Bản ghi gần nhất; null khi đã bị dọn vì vượt trần 50 MB */
  audio: Blob | null;
  audioBytes: number;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export class ChunkUpDB extends Dexie {
  library!: Table<LibraryChunk, string>;
  notes!: Table<Note, string>;
  cards!: Table<CardRow, string>;
  reviewLogs!: Table<ReviewLogRow, string>;
  cache!: Table<CacheRow, string>;
  settings!: Table<SettingRow, string>;
  shadowing!: Table<ShadowRow, string>;

  constructor(name = 'chunkup') {
    super(name);
    // Đổi schema: thêm version(2) + upgrade + test migration, KHÔNG sửa version(1).
    // Không đánh index `retired`: IndexedDB bỏ qua giá trị boolean khi đánh index.
    this.version(1).stores({
      library: 'id, level, pack, *topics, headword',
      notes: 'id, status, origin, libraryId, updatedAt, *tags',
      cards: 'id, noteId, facet, dueAt, [noteId+facet]',
      reviewLogs: 'id, cardId, noteId, reviewedAt',
      cache: 'key, kind, createdAt',
      settings: 'key',
    });
    // v2 (GĐ 9): thêm bảng nhại theo. Chỉ thêm bảng mới, không đổi dữ liệu cũ nên không cần upgrade().
    this.version(2).stores({
      shadowing: 'id, &sentenceKey, updatedAt',
    });

    // Chốt chặn cuối: log chỉ thêm, kể cả khi có code đi vòng qua repository
    this.reviewLogs.hook('updating', () => {
      throw new Error('reviewLogs chỉ thêm, không được sửa');
    });
    this.reviewLogs.hook('deleting', () => {
      throw new Error('reviewLogs chỉ thêm, không được xoá');
    });
  }
}

/** DB dùng chung cho app thật; test tự tạo DB riêng. Dexie chỉ mở kết nối khi có truy vấn đầu tiên. */
export const db = new ChunkUpDB();
