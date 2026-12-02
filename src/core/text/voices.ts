// Xếp hạng giọng đọc — cùng luật với tools/voice-lab.html (docs/06 mục 2).
// Hàm thuần: nhận danh sách {name, lang}, không đụng API trình duyệt.

/** Tên thường gặp của giọng nam (chỉ để gợi ý, không chắc chắn) — chép từ voice-lab */
export const MALE_HINT =
  /\b(Guy|Andrew|Brian|Christopher|Eric|Roger|Steffan|Davis|Tony|Jason|Ryan|Thomas|William|Liam|Connor|Mitchell|Prabhat|Ken|George|Daniel|David|Mark|James|Oliver|Alfie|Elliot|Ethan|Noah|Male)\b/i;

export interface VoiceInfo {
  name: string;
  lang: string;
}

export const isNatural = (v: VoiceInfo) => /natural|neural|online/i.test(v.name);
export const isEnglish = (v: VoiceInfo) => /^en([-_]|$)/i.test(v.lang);
export const isLikelyMale = (v: VoiceInfo) => MALE_HINT.test(v.name);

/** Natural trước → tiếng Anh → có vẻ giọng nam → theo tên */
export function rankVoices<T extends VoiceInfo>(voices: readonly T[]): T[] {
  const n = (b: boolean) => (b ? 1 : 0);
  return [...voices].sort(
    (a, b) =>
      n(isNatural(b)) - n(isNatural(a)) ||
      n(isEnglish(b)) - n(isEnglish(a)) ||
      n(isLikelyMale(b)) - n(isLikelyMale(a)) ||
      a.name.localeCompare(b.name),
  );
}

/**
 * Giọng sẽ dùng: giọng đã chọn trong Cài đặt nếu máy còn có; không thì giọng Natural tiếng Anh
 * có vẻ là nam; không thì giọng tiếng Anh đầu tiên; không có tiếng Anh thì null.
 */
export function pickVoice<T extends VoiceInfo>(voices: readonly T[], preferred: string): T | null {
  const chosen = preferred ? voices.find((v) => v.name === preferred) : undefined;
  if (chosen) return chosen;
  const ranked = rankVoices(voices);
  return ranked.find((v) => isNatural(v) && isEnglish(v) && isLikelyMale(v)) ?? ranked.find(isEnglish) ?? null;
}
