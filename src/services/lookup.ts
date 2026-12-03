// Gọi mạng cho bong bóng tra từ (docs/05 mục 5): từ điển EN miễn phí + dịch (Google miễn phí / Azure).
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

// Dịch miễn phí không cần key — cùng nguồn DDict dùng (Google), lỗi/hết lượt thì sang MyMemory.
// Cả hai cho gọi thẳng từ trình duyệt (CORS mở), không cần xin thêm quyền extension.
const GOOGLE = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&dt=bd&q=';
const MYMEMORY = 'https://api.mymemory.translated.net/get?langpair=en|vi&q=';

/** Đọc kết quả Google: [0] = các đoạn dịch, [1] = từ điển [[từ loại, [nghĩa…]], …] */
export function parseGoogle(data: unknown): { text: string; dict: string[] } {
  const d = data as [[string?][]?, [string, string[]][]?] | null;
  const text = (d?.[0] ?? [])
    .map((seg) => seg?.[0] ?? '')
    .join('')
    .trim();
  const dict: string[] = [];
  for (const [, terms] of d?.[1] ?? []) for (const t of terms ?? []) if (t && !dict.includes(t)) dict.push(t);
  return { text, dict };
}

async function googleOne(fetch: FetchLike, text: string) {
  const res = await fetch(GOOGLE + encodeURIComponent(text));
  if (!res.ok) throw new Error(`Google Dịch lỗi ${res.status}`);
  return parseGoogle(await res.json());
}

async function myMemoryOne(fetch: FetchLike, text: string) {
  const res = await fetch(MYMEMORY + encodeURIComponent(text));
  if (!res.ok) throw new Error(`MyMemory lỗi ${res.status}`);
  const j = (await res.json()) as { responseData?: { translatedText?: string }; responseStatus?: number };
  const t = j.responseData?.translatedText?.trim() ?? '';
  if (!t || (j.responseStatus ?? 200) !== 200) throw new Error('MyMemory hết lượt');
  return { text: t, dict: [] as string[] };
}

export async function freeTranslator(fetch: FetchLike, req: LookupRequest) {
  const one = (t: string) => googleOne(fetch, t).catch(() => myMemoryOne(fetch, t));
  const sameAsSentence = req.text.trim() === req.sentence.trim();
  const [a, b] = await Promise.all([one(req.text), sameAsSentence ? null : one(req.sentence)]);
  // Một từ: lấy vài nghĩa từ điển (như DDict); cụm/câu: lấy bản dịch
  const meanings = a.dict.length > 0 ? [a.text, ...a.dict.filter((x) => x !== a.text)].slice(0, 4) : [a.text];
  return { meaningVi: meanings.filter(Boolean), sentenceVi: sameAsSentence ? a.text : (b?.text ?? '') };
}

export interface LookupDeps {
  fetch: FetchLike;
  cache: KV;
  prefs: () => Promise<LookupPrefs>;
  translator: () => Promise<'free' | 'azure' | 'libraryOnly' | 'ai'>;
}

/** Phần mạng của một lần tra: cache trước, rồi chạy song song từ điển + dịch; nguồn lỗi thì ghi lại, không ném */
export function makeRemoteLookup(deps: LookupDeps) {
  return async function remote(req: LookupRequest, now: Date): Promise<LookupRemote & { fromCache: boolean }> {
    const prefs = await deps.prefs();
    // Chế độ English: không gửi chữ đi dịch sang tiếng Việt (khoá cache 'free' không chứa bản dịch)
    const choice = req.lang === 'en' ? 'libraryOnly' : await deps.translator();
    const useAzure = choice === 'azure' && prefs.azureKey.trim() !== '';
    // Chọn Azure mà chưa nhập key thì vẫn dịch bằng nguồn miễn phí, khỏi phải để trống
    const useFree = !useAzure && (choice === 'free' || choice === 'azure');
    const key = cacheKey(req, useAzure ? 'azure' : useFree ? 'google' : 'free');
    // Cờ "đang tắt dịch" tính lại mỗi lần, KHÔNG lấy từ cache: bản cache cũ (trước khi có cờ) từng làm
    // mất nút "Bật dịch miễn phí"
    const off = choice === 'libraryOnly' && req.lang !== 'en' ? { translatorOff: true as const } : {};
    const hit = await deps.cache.get<CacheEntry<LookupRemote>>(key);
    if (hit && isFresh(hit, now)) {
      const { translatorOff: _old, ...value } = hit.value;
      return { ...value, ...off, fromCache: true };
    }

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
        : useFree
          ? freeTranslator(deps.fetch, req).catch((e: Error) => {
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
    return { ...value, ...off, fromCache: false };
  };
}
