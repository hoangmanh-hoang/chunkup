// Tuỳ chọn tra từ để trong storage.local: content script đọc được trực tiếp, và key Azure
// không đi vào file sao lưu (key là bí mật, mỗi máy tự nhập).
import { browser } from 'wxt/browser';
import { DEFAULT_PREFS, type LookupPrefs, PREFS_KEY } from './lookup';

export async function readPrefs(): Promise<LookupPrefs> {
  const v = (await browser.storage.local.get(PREFS_KEY))[PREFS_KEY] as Partial<LookupPrefs> | undefined;
  return { ...DEFAULT_PREFS, ...v };
}

export async function writePrefs(patch: Partial<LookupPrefs>): Promise<LookupPrefs> {
  const next = { ...(await readPrefs()), ...patch };
  await browser.storage.local.set({ [PREFS_KEY]: next });
  return next;
}

/** Xoá cache tra từ (khoá "lk:…"); giữ tuỳ chọn */
export async function clearLookupCache(): Promise<number> {
  const all = await browser.storage.local.get(null);
  const keys = Object.keys(all).filter((k) => k.startsWith('lk:'));
  if (keys.length) await browser.storage.local.remove(keys);
  return keys.length;
}
