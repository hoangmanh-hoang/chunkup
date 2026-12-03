// Tin nhắn giữa content script / side panel và background (docs/05 mục 3).
import { browser } from 'wxt/browser';
import type { LookupRequest, LookupResult } from '../core/lookup';
import type { SaveFromWeb } from '../data/lookup';

export type ToBackground =
  | { type: 'PING' }
  | { type: 'LOOKUP'; req: LookupRequest }
  | { type: 'SAVE_NOTE'; input: SaveFromWeb }
  | { type: 'OPEN_APP'; hash: string }
  | { type: 'SHADOW'; sentence: string }
  | { type: 'RESCHEDULE' }
  | { type: 'TEST_REMINDER' }
  | { type: 'SET_TRANSLATOR'; translator: 'free' | 'azure' | 'libraryOnly' };

export type ToContent = { type: 'LOOKUP_SELECTION' } | { type: 'GET_SELECTION' };

/** Câu chờ nhại theo, side panel đọc khi mở */
export const SHADOW_PENDING_KEY = 'shadowPending';

export type Reply<T> = { ok: true; value: T } | { ok: false; error: string };

export type LookupReply = Reply<LookupResult>;
export type SaveReply = Reply<{ noteId: string; duplicate: boolean }>;

/** Gửi lên background; extension vừa nạp lại thì trang cũ mất kết nối → trả lỗi dễ hiểu thay vì ném */
export async function ask<T>(msg: ToBackground): Promise<Reply<T>> {
  try {
    const r = (await browser.runtime.sendMessage(msg)) as Reply<T> | undefined;
    return r ?? { ok: false, error: 'Không có phản hồi' };
  } catch {
    return { ok: false, error: 'Mất kết nối với ChunkUp — tải lại trang rồi thử lại' };
  }
}
