// Bản gắn sẵn DB của app cho phiên ôn tập — component gọi các hàm này, không gọi Dexie trực tiếp.

import type { Schedulers } from '../core/scheduler';
import type { LibraryChunk, Settings } from '../core/types';
import { getLang } from '../services/langState';
import { db } from './db';
import { draftBundle } from './draftBundle';
import { makeDraftService } from './drafts';
import { chunkDetail, libraryOverview } from './library';
import { makeNotebook } from './notebook';
import { makeRepos } from './repositories';
import { type CommitInput, commitReview, introduceLibraryChunk, loadSession } from './session';
import { makeShadowing } from './shadowing';
import { statsOverview, storageUsage, todayStatus } from './stats';
import { makeThemeStore } from './theme';
import { makeTuning } from './tuning';

const repos = makeRepos(db);
/** Sổ tay cá nhân (GĐ 7) */
export const notebookService = {
  ...makeNotebook(db),
  /** Nguồn gợi ý cụm: mọi cụm thư viện kèm mẫu match */
  suggestSources: async () =>
    (await repos.libraryRepo.list()).map((c) => ({ id: c.id, chunk: c.chunk, match: c.match })),
};
/** Nhại theo (GĐ 9) */
export const shadowService = makeShadowing(db);
/** Màn Duyệt dữ liệu: lô nháp đóng gói sẵn + quyết định lưu trong DB */
export const draftService = makeDraftService(db, draftBundle);
/** Nhãn cho cụm cần sửa nội dung (câu ví dụ kém, nghĩa mơ hồ...) */
export const NEEDS_FIX_TAG = 'can-sua';

export const sessionService = {
  load: (now: Date) => loadSession(db, now, { lang: getLang() }),
  introduce: (lib: LibraryChunk, s: Schedulers, now: Date) => introduceLibraryChunk(db, lib, s, now),
  commit: (s: Schedulers, settings: Settings, input: CommitInput, now: Date) =>
    commitReview(db, s, settings, input, now),
  library: (id: string) => repos.libraryRepo.get(id),
  /** Màn Thư viện: mọi cụm kèm trạng thái và cấp */
  libraryOverview: () => libraryOverview(db),
  chunkDetail: (libraryId: string) => chunkDetail(db, libraryId),
  setKnown: (libraryId: string, known: boolean) => repos.libraryRepo.setKnown(libraryId, known, new Date()),
  /** "Thẻ này chưa tốt": gắn nhãn để sửa nội dung sau (đề xuất #6) — không xoá, không đổi lịch ôn */
  async flagForFix(noteId: string) {
    const note = await repos.notesRepo.get(noteId);
    if (!note || note.tags.includes(NEEDS_FIX_TAG)) return;
    await repos.notesRepo.update(noteId, { tags: [...note.tags, NEEDS_FIX_TAG] }, new Date());
  },
  /** Số liệu cho trang Hôm nay */
  async today(now: Date) {
    const s = await loadSession(db, now);
    const items = s.queue.items;
    const mastered = (await repos.notesRepo.list({ status: 'mastered' })).length;
    // Ước lượng phút: thẻ ôn theo trung vị kỹ năng, cụm mới tính như một lượt nhận diện + phần giới thiệu
    const ms = items.reduce((sum, x) => sum + s.msPerReview[x.facet] * (x.kind === 'new-library' ? 3 : 1), 0);
    return {
      due: items.filter((x) => x.kind === 'review').length,
      fresh: items.filter((x) => x.kind !== 'review').length,
      mastered,
      minutes: Math.ceil(ms / 60_000),
    };
  },
};

/** Thống kê & động lực (GĐ 10) */
export const statsService = {
  today: (now: Date) => todayStatus(db, now),
  overview: (now: Date) => statsOverview(db, now),
  storage: () => storageUsage(db),
  clearAudio: () => makeShadowing(db).clearAudio(),
};

/** Tối ưu tham số FSRS từ log riêng (GĐ 11a) */
export const tuningService = makeTuning(db);

/** Tuỳ chọn giao diện (linh vật) */
/** Chủ đề nền + ảnh nền (chỉ trên máy này) */
export const themeStore = makeThemeStore(db);

export const uiPrefsService = {
  mascot: async () => (await repos.settingsRepo.get()).mascot ?? 'owl',
  setMascot: (mascot: NonNullable<Settings['mascot']>, now: Date) => repos.settingsRepo.update({ mascot }, now),
};
