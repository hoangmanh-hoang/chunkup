// Gọi mạng cho bong bóng tra từ (docs/05 mục 5): từ điển EN miễn phí + dịch Azure (nếu có key).
// Chạy trong background; cache 30 ngày trong storage.local nên tra lại là tức thì.
import {
  type CacheEntry,
  cacheKey,
  dictionaryWord,
  isFresh,
  type LookupRemote,
  type LookupRequest,
  parseFreeDictionary,
} from '../core/lookup';

export type FetchLike = (url: string, init?: RequestInit) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>;

/** Khoá đọc/ghi đơn giản (storage.local khi chạy thật, Map khi test) */
export interface KV {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
}

export interface LookupPrefs {
  /** Nhấp đúp vào từ thì hiện bong bóng ngay */
  dblClick: boolean;
  azureKey: string;
  /** Vùng của tài nguyên Azure (vd. southeastasia); để trống nếu tài nguyên là "global" */
  azureRegion: string;
}
export const DEFAULT_PREFS: LookupPrefs = { dblClick: true, azureKey: '', azureRegion: '' };
export const PREFS_KEY = 'lookupPrefs';

export async function freeDictionary(fetch: FetchLike, word: string) {
  const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
  if (res.status === 404) return { senses: [] }; // từ không có trong từ điển — không phải lỗi
  if (!res.ok) throw new Error(`từ điển lỗi ${res.status}`);
  return parseFreeDictionary(await res.json());
}

const AZURE = 'https://api.cognitive.microsofttranslator.com';

export async function azureTranslator(fetch: FetchLike, prefs: LookupPrefs, req: LookupRequest) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Ocp-Apim-Subscription-Key': prefs.azureKey,
  };
  if (prefs.azureRegion.trim()) headers['Ocp-Apim-Subscription-Region'] = prefs.azureRegion.trim();
  const call = async (path: string, body: unknown) => {
    const res = await fetch(`${AZURE}${path}?api-version=3.0&from=en&to=vi`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(res.status === 401 ? 'key Azure sai' : `Azure lỗi ${res.status}`);
    return res.json();
  };
  const word = dictionaryWord(req.text);
  const sameAsSentence = req.text.trim() === req.sentence.trim();
  const texts = sameAsSentence ? [req.text] : [req.text, req.sentence];
  const [dict, tr] = await Promise.all([
    word ? call('/dictionary/lookup', [{ Text: word }]) : Promise.resolve(null),
    call(
      '/translate',
      texts.map((Text) => ({ Text })),
    ),
  ]);
  const meanings: string[] = [];
  const d = (dict as { translations?: { displayTarget?: string }[] }[] | null)?.[0]?.translations ?? [];
  for (const t of d.slice(0, 4)) if (t.displayTarget) meanings.push(t.displayTarget);
  const trs = (tr as { translations?: { text?: string }[] }[]).map((x) => x.translations?.[0]?.text ?? '');
  if (meanings.length === 0 && trs[0]) meanings.push(trs[0]);
  return { meaningVi: meanings, sentenceVi: sameAsSentence ? trs[0] : trs[1] };
}

export interface LookupDeps {
  fetch: FetchLike;
  cache: KV;
  prefs: () => Promise<LookupPrefs>;
  translator: () => Promise<'azure' | 'libraryOnly' | 'ai'>;
}

/** Phần mạng của một lần tra: cache trước, rồi chạy song song từ điển + dịch; nguồn lỗi thì ghi lại, không ném */
export function makeRemoteLookup(deps: LookupDeps) {
  return async function remote(req: LookupRequest, now: Date): Promise<LookupRemote & { fromCache: boolean }> {
    const prefs = await deps.prefs();
    // Chế độ English: không gửi chữ đi dịch sang tiếng Việt (khoá cache 'free' không chứa bản dịch)
    const useAzure = req.lang !== 'en' && (await deps.translator()) === 'azure' && prefs.azureKey.trim() !== '';
    const key = cacheKey(req, useAzure ? 'azure' : 'free');
    const hit = await deps.cache.get<CacheEntry<LookupRemote>>(key);
    if (hit && isFresh(hit, now)) return { ...hit.value, fromCache: true };

    const errors: string[] = [];
    const word = dictionaryWord(req.text);
    const [dict, tr] = await Promise.all([
      word
        ? freeDictionary(deps.fetch, word).catch((e: Error) => {
            errors.push(e.message || 'từ điển lỗi');
            return null;
          })
        : null,
      useAzure
        ? azureTranslator(deps.fetch, prefs, req).catch((e: Error) => {
            errors.push(e.message || 'dịch lỗi');
            return null;
          })
        : null,
    ]);
    const value: LookupRemote = {
      ...(dict?.ipa ? { ipa: dict.ipa } : {}),
      senses: dict?.senses ?? [],
      meaningVi: tr?.meaningVi ?? [],
      ...(tr?.sentenceVi ? { sentenceVi: tr.sentenceVi } : {}),
      errors,
    };
    // Lỗi mạng thì không cache, để lần sau tra lại
    if (errors.length === 0) await deps.cache.set(key, { at: now.toISOString(), value });
    return { ...value, fromCache: false };
  };
}
