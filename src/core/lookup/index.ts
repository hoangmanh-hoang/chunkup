// Tra từ trên web (docs/05). Hàm thuần: tách câu quanh phần bôi đen, đọc kết quả từ điển,
// cache 30 ngày. Phần gọi mạng nằm ở src/services/lookup.ts.
import type { Suggestion } from '../chunks/suggest';
import type { VoiceSettings } from '../types';

export interface Sense {
  pos: string;
  defEn: string;
}

/** Phần lấy từ mạng — được cache */
export interface LookupRemote {
  ipa?: string;
  senses: Sense[];
  /** Nghĩa tiếng Việt của chữ bôi đen (từ điển song ngữ hoặc bản dịch) */
  meaningVi: string[];
  sentenceVi?: string;
  /** Nguồn nào lỗi (mất mạng, sai key…) — hiện nhỏ trong bong bóng, không chặn việc lưu */
  errors: string[];
  /** Đang tắt dịch (chọn "Chỉ thư viện") — bong bóng mời bật dịch miễn phí bằng một cú bấm */
  translatorOff?: boolean;
}

export interface LookupRequest {
  text: string;
  sentence: string;
  /** Vị trí phần bôi đen trong câu */
  selStart: number;
  selEnd: number;
  /** 'en' = chế độ English: không dịch sang tiếng Việt, chỉ định nghĩa tiếng Anh */
  lang?: 'vi' | 'en';
}

export interface LookupResult extends LookupRequest, LookupRemote {
  suggestions: Suggestion[];
  /** Cụm thư viện khớp tốt nhất (nếu có): nghĩa, khung, cấp */
  library?: { id: string; chunk: string; pattern: string; meaningVi: string; meaningEn?: string; level: string };
  /** Các cụm (chữ thường) đã có trong sổ tay — nút Lưu đổi thành "✓ Đã lưu" */
  savedChunks: string[];
  voice: VoiceSettings;
  fromCache: boolean;
  ms: number;
}

const MAX_TEXT = 300;

/**
 * Câu chứa phần bôi đen trong một khối văn bản. Dùng Intl.Segmenter (docs/05 mục 3);
 * phần bôi đen vắt qua nhiều câu thì lấy từ đầu câu đầu tới cuối câu cuối.
 */
export function sentenceAround(rawBlock: string, rawStart: number, rawEnd: number): LookupRequest {
  // Gộp mọi khoảng trắng (kể cả xuống dòng do định dạng HTML) trước khi tách câu:
  // Segmenter coi dấu xuống dòng là hết câu, mà textContent của trang web đầy xuống dòng vô nghĩa.
  let block = '';
  let start = 0;
  let end = 0;
  for (let i = 0; i <= rawBlock.length; i++) {
    if (i === rawStart) start = block.length;
    if (i === rawEnd) end = block.length;
    const ch = rawBlock[i];
    if (ch === undefined) break;
    if (/\s/.test(ch)) {
      if (!block.endsWith(' ')) block += ' ';
    } else block += ch;
  }
  const text = block.slice(start, end).trim();
  const seg = new Intl.Segmenter('en', { granularity: 'sentence' });
  let a = 0;
  let b = block.length;
  for (const s of seg.segment(block)) {
    const sEnd = s.index + s.segment.length;
    if (s.index <= start && start < sEnd) a = s.index;
    if (s.index < end && end <= sEnd) {
      b = sEnd;
      break;
    }
  }
  const raw = block.slice(a, b);
  const lead = raw.length - raw.trimStart().length;
  let sentence = raw.trim();
  let selStart = Math.max(0, start - a - lead);
  let selEnd = Math.min(sentence.length, end - a - lead);
  // Đoạn quá dài (bảng, đoạn không có dấu câu): cắt cửa sổ quanh phần bôi đen
  if (sentence.length > MAX_TEXT) {
    const from = Math.max(0, selStart - 120);
    const to = Math.min(sentence.length, Math.max(selEnd + 120, from + 200));
    sentence = sentence.slice(from, to).trim();
    selStart -= from;
    selEnd -= from;
  }
  // Bỏ khoảng trắng thừa ở mép phần bôi đen
  const found = sentence.toLowerCase().indexOf(text.toLowerCase(), Math.max(0, selStart - 2));
  if (found >= 0) {
    selStart = found;
    selEnd = found + text.length;
  }
  // Bôi hụt nửa chữ ("into acc|ount") thì nới ra trọn chữ — tra "acc" vô nghĩa (giống DDict)
  const inWord = (i: number) => /[\p{L}\p{N}'’-]/u.test(sentence[i] ?? '');
  while (selStart > 0 && inWord(selStart - 1) && inWord(selStart)) selStart--;
  while (selEnd < sentence.length && inWord(selEnd) && inWord(selEnd - 1)) selEnd++;
  return { text: sentence.slice(selStart, selEnd), sentence, selStart, selEnd };
}

/** Chữ bôi đen có đáng tra không: có chữ cái Latin, không quá dài */
export function isLookupable(text: string): boolean {
  const t = text.trim();
  return t.length > 0 && t.length <= MAX_TEXT && /[a-z]/i.test(t);
}

interface FreeDictEntry {
  phonetic?: string;
  phonetics?: { text?: string }[];
  meanings?: { partOfSpeech?: string; definitions?: { definition?: string }[] }[];
}

/** Đọc JSON của api.dictionaryapi.dev: IPA + tối đa 2 nghĩa mỗi từ loại, tối đa 4 dòng */
export function parseFreeDictionary(json: unknown): { ipa?: string; senses: Sense[] } {
  if (!Array.isArray(json)) return { senses: [] };
  const entries = json as FreeDictEntry[];
  const ipa =
    entries.map((e) => e.phonetic).find((p) => p?.trim()) ??
    entries.flatMap((e) => e.phonetics ?? []).find((p) => p.text?.trim())?.text;
  const senses: Sense[] = [];
  for (const e of entries)
    for (const m of e.meanings ?? []) {
      for (const d of (m.definitions ?? []).slice(0, 2)) {
        if (d.definition && senses.length < 4) senses.push({ pos: m.partOfSpeech ?? '', defEn: d.definition });
      }
    }
  return { ...(ipa ? { ipa: ipa.trim() } : {}), senses };
}

/** Chỉ tra từ điển khi bôi đen một từ (hoặc cụm ngắn ≤ 3 từ) */
export function dictionaryWord(text: string): string | null {
  const t = text.trim().toLowerCase();
  if (!/^[a-z][a-z' -]*$/.test(t) || t.split(/\s+/).length > 3) return null;
  return t;
}

// ---- Cache 30 ngày ----
export const CACHE_DAYS = 30;
export interface CacheEntry<T> {
  at: string;
  value: T;
}
export const cacheKey = (r: Pick<LookupRequest, 'text' | 'sentence'>, translator: string) =>
  `lk:${translator}:${r.text.toLowerCase()}|${r.sentence}`;

export function isFresh(entry: CacheEntry<unknown> | undefined, now: Date, days = CACHE_DAYS): boolean {
  if (!entry) return false;
  const at = Date.parse(entry.at);
  const age = now.getTime() - at;
  return Number.isFinite(at) && age >= 0 && age < days * 86_400_000;
}
