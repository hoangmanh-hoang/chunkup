// Ngôn ngữ giao diện: 'vi' (mặc định) hoặc 'en' (chế độ tiếng Anh hoàn toàn, không chữ Việt nào).
// Lưu ở 2 nơi:
// - localStorage: trang extension/PWA đọc được NGAY LÚC NẠP (đồng bộ) → không nháy chữ Việt rồi mới đổi.
// - storage.local: content script chạy trên trang web khác (localStorage là của trang đó) đọc ở đây.
import { browser } from 'wxt/browser';
import type { Lang } from '../core/lang';
import { setLangState } from '../services/langState';
import { enStrings } from './strings.en';
import { setStrings, viText } from './strings.vi';

export type { Lang };
export const LANG_KEY = 'uiLang';

let lang: Lang = 'vi';
export const currentLang = (): Lang => lang;
export const isEnglish = (): boolean => lang === 'en';

function apply(l: Lang) {
  lang = l;
  setLangState(l);
  setStrings(l === 'en' ? enStrings : viText);
  if (typeof document !== 'undefined') document.documentElement.lang = l;
}

/** Trang extension/PWA: đọc đồng bộ từ localStorage */
export function initLangSync(): void {
  try {
    apply(localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'vi');
  } catch {
    apply('vi');
  }
}

/** Content script / background: đọc từ storage.local */
export async function initLangAsync(): Promise<Lang> {
  const r = await browser.storage.local.get(LANG_KEY).catch(() => ({}) as Record<string, unknown>);
  apply(r[LANG_KEY] === 'en' ? 'en' : 'vi');
  return lang;
}

/** Đổi ngôn ngữ: ghi cả 2 nơi rồi tải lại trang để mọi chữ đổi theo */
export async function setLang(l: Lang): Promise<void> {
  try {
    localStorage.setItem(LANG_KEY, l);
  } catch {}
  await browser.storage.local.set({ [LANG_KEY]: l });
  location.reload();
}
