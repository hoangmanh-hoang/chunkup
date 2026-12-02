import { z } from 'zod';
import starter from '../../data/seed/starter-sample.json';
import { libraryChunkSchema } from '../core/schemas';
import type { LibraryChunk } from '../core/types';
import type { ChunkUpDB } from './db';

// Thư viện đóng gói theo app: 17 cụm mẫu + mọi file đã duyệt trong data/library/*.json
// (không gồm data/library/drafts/). Thêm/sửa file rồi build lại là máy đã cài tự nhận.
const libraryFiles = import.meta.glob('../../data/library/*.json', { eager: true, import: 'default' });

export function bundledLibrary(): unknown[] {
  const files = Object.keys(libraryFiles).sort();
  return [
    ...(starter as unknown[]),
    ...files.flatMap((f) => (Array.isArray(libraryFiles[f]) ? (libraryFiles[f] as unknown[]) : [])),
  ];
}

/**
 * Dấu vân tay nội dung (FNV-1a 32-bit trên JSON). Thay cho số phiên bản tăng tay:
 * nội dung đổi là dấu đổi, không thể quên tăng số như trước.
 */
export function fingerprint(data: unknown): string {
  const s = JSON.stringify(data);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${h.toString(16).padStart(8, '0')}-${s.length}`;
}

const MARK_KEY = 'libraryFingerprint';

export interface SeedResult {
  loaded: boolean;
  fingerprint: string;
  count: number;
}

/** So nội dung, bỏ qua dấu `reviewed`; hai bên đều qua zod nên thứ tự trường giống nhau */
const contentOf = (c: LibraryChunk) => JSON.stringify({ ...c, reviewed: false });

/**
 * Đồng bộ thư viện đóng gói vào DB khi nội dung khác lần nạp trước. Gọi lại bao nhiêu lần cũng an toàn.
 * Không xoá cụm nào (cụm đang học vẫn giữ); cụm đã duyệt mà nội dung không đổi thì giữ dấu duyệt.
 */
export async function ensureLibrary(db: ChunkUpDB, now: Date, data: unknown = bundledLibrary()): Promise<SeedResult> {
  const fp = fingerprint(data);
  // Một giao dịch duy nhất: ghi dở thì dấu không đổi, và nhiều nơi gọi cùng lúc phải xếp hàng
  return db.transaction('rw', db.library, db.settings, async () => {
    const mark = await db.settings.get(MARK_KEY);
    if (mark?.value === fp) return { loaded: false, fingerprint: fp, count: await db.library.count() };

    const rows = z.array(libraryChunkSchema).parse(data);
    const ids = new Set<string>();
    for (const r of rows) {
      if (ids.has(r.id)) throw new Error(`Thư viện đóng gói bị trùng id: ${r.id}`);
      ids.add(r.id);
    }
    const old = await db.library.bulkGet(rows.map((r) => r.id));
    await db.library.bulkPut(
      rows.map((row, i) => {
        const prev = old[i];
        const keep = prev?.reviewed && contentOf(libraryChunkSchema.parse(prev)) === contentOf(row);
        return keep ? { ...row, reviewed: true } : row;
      }),
    );
    const at = now.toISOString();
    await db.settings.put({ key: MARK_KEY, value: fp, createdAt: mark?.createdAt ?? at, updatedAt: at });
    return { loaded: true, fingerprint: fp, count: await db.library.count() };
  });
}
