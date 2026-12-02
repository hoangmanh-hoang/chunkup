// Duyệt các lô nháp data/library/drafts/*.json (docs/08 GĐ 5, docs/04 mục 5).
// Lô nháp được đóng gói vào extension lúc build; quyết định duyệt lưu trong bảng settings
// (khoá "draftReview:<tên file>") nên đóng tab hay học xen giữa không mất.
import { z } from 'zod';
import { checkChunk } from '../core/library/validate';
import type { LibraryChunk } from '../core/types';
import type { ChunkUpDB } from './db';
import { makeRepos } from './repositories';

export type Decision = 'accepted' | 'rejected';

export interface DraftEntry {
  draft: LibraryChunk;
  decision?: Decision;
  /** Bản đã sửa (nếu người duyệt sửa) — đây là bản được nạp/xuất thay cho bản nháp */
  edited?: LibraryChunk;
}

export interface DraftFile {
  file: string;
  entries: DraftEntry[];
}

const decisionSchema = z.record(
  z.string(),
  z.object({ decision: z.enum(['accepted', 'rejected']), edited: z.unknown().optional(), at: z.string() }),
);
const keyOf = (file: string) => `draftReview:${file}`;

/** Lô nháp đóng gói sẵn: { 'tên-file.json': [cụm...] } */
export type DraftBundle = Record<string, unknown>;

export function makeDraftService(db: ChunkUpDB, bundle: DraftBundle) {
  const repos = makeRepos(db);

  async function decisions(file: string) {
    const row = await db.settings.get(keyOf(file));
    return decisionSchema.catch({}).parse(row?.value ?? {});
  }

  async function list(): Promise<DraftFile[]> {
    const out: DraftFile[] = [];
    for (const file of Object.keys(bundle).sort()) {
      const raw = bundle[file];
      const drafts = (Array.isArray(raw) ? raw : []).map((e) => checkChunk(e)).flatMap((r) => (r.ok ? [r.chunk] : []));
      const dec = await decisions(file);
      out.push({
        file,
        entries: drafts.map((draft) => {
          const d = dec[draft.id];
          const edited = d?.edited ? checkChunk(d.edited) : null;
          return { draft, decision: d?.decision, edited: edited?.ok ? edited.chunk : undefined };
        }),
      });
    }
    return out;
  }

  /**
   * Chấp nhận (có thể kèm bản sửa) → nạp vào thư viện học với reviewed: true.
   * Bỏ → ghi nhận; nếu trước đó đã chấp nhận mà chưa ai học thì gỡ khỏi thư viện.
   * Bản sửa hỏng thì báo lỗi, không ghi gì.
   */
  async function decide(file: string, id: string, decision: Decision | null, edited: unknown, now: Date) {
    let fixed: LibraryChunk | undefined;
    if (edited !== undefined) {
      const r = checkChunk(edited);
      if (!r.ok) throw new Error(r.errors.join('\n'));
      if (r.chunk.id !== id) throw new Error('Không được đổi id của cụm khi sửa');
      fixed = r.chunk;
    }
    const at = now.toISOString();
    const files = await list();
    const entry = files.find((f) => f.file === file)?.entries.find((e) => e.draft.id === id);
    if (!entry) throw new Error(`Không có cụm ${id} trong ${file}`);

    await db.transaction('rw', [db.settings, db.library, db.notes], async () => {
      const row = await db.settings.get(keyOf(file));
      const dec = decisionSchema.catch({}).parse(row?.value ?? {});
      if (decision === null) delete dec[id];
      else dec[id] = { decision, ...(fixed ? { edited: fixed } : entry.edited ? { edited: entry.edited } : {}), at };
      await db.settings.put({ key: keyOf(file), value: dec, createdAt: row?.createdAt ?? at, updatedAt: at });

      if (decision === 'accepted') {
        const chunk = fixed ?? entry.edited ?? entry.draft;
        await repos.libraryRepo.upsertMany([{ ...chunk, reviewed: true }]);
      } else {
        // Chỉ gỡ khỏi thư viện khi chưa ai học cụm này (đã học thì giữ để không mồ côi lịch ôn)
        const studied = await db.notes.where('libraryId').equals(id).count();
        if (!studied) await db.library.delete(id);
      }
    });
  }

  /** Các cụm đã chấp nhận của một lô, dạng sẵn sàng đặt vào data/library/ */
  async function exportAccepted(file: string): Promise<LibraryChunk[]> {
    const f = (await list()).find((x) => x.file === file);
    return (f?.entries ?? [])
      .filter((e) => e.decision === 'accepted')
      .map((e) => ({ ...(e.edited ?? e.draft), reviewed: true }));
  }

  return { list, decide, exportAccepted };
}
