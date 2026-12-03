// Gợi ý cụm quanh chữ người học bôi đen (docs/05 mục 4). Hàm thuần, không dùng thư viện gán từ loại
// (chốt không dùng compromise): khớp thư viện trước, rồi vài luật tách cụm dựa trên danh sách từ chức năng.
import { findMatch, forms, IRREGULAR, tokenToWord } from './match';

export interface SuggestSource {
  id: string;
  chunk: string;
  match: readonly string[];
}

export interface Suggestion {
  chunk: string;
  /** Có khi gợi ý đến từ thư viện: lưu sẽ gắn nghĩa/ví dụ của cụm thư viện */
  libraryId?: string;
  from: 'library' | 'rule' | 'selection';
}

const PREPS = new Set(
  'about above across after against along among around at before behind below beside between by down during for from in inside into like of off on onto out over through to toward towards under until up upon with within without away back forward'.split(
    ' ',
  ),
);
const DETS = new Set(
  'a an the some any my your his her its our their this that these those no every each much many more'.split(' '),
);
/** Động từ "nhẹ" hay đi với danh từ thành cụm: make a decision, take a break, pay attention to */
const LIGHT = [
  'make',
  'take',
  'have',
  'do',
  'get',
  'give',
  'pay',
  'keep',
  'catch',
  'set',
  'go',
  'come',
  'put',
  'bring',
  'hold',
  'run',
  'raise',
  'reach',
];
const PRONOUN: Record<string, string> = {
  me: 'sb',
  you: 'sb',
  him: 'sb',
  her: 'sb',
  us: 'sb',
  them: 'sb',
  it: 'sth',
  this: 'sth',
  that: 'sth',
};

/** Chữ trông như đã chia (-ed, -s) nhưng vốn là dạng gốc */
const BASE_FORMS = new Set(
  'need feed seed speed weed bed red shed bus gas yes this his always news series species means lens plus thus'.split(
    ' ',
  ),
);

const irregularLemma = new Map<string, string>();
for (const [lemma, fs] of Object.entries(IRREGULAR))
  for (const f of fs) if (!irregularLemma.has(f)) irregularLemma.set(f, lemma);

/** Dạng gốc gần đúng của một chữ (đảo ngược forms()). Không chắc thì giữ nguyên. */
export function lemmaOf(word: string): string {
  const w = word.toLowerCase();
  if (BASE_FORMS.has(w)) return w;
  const irr = irregularLemma.get(w);
  if (irr) return irr;
  const cands: string[] = [];
  if (w.endsWith('ies')) cands.push(`${w.slice(0, -3)}y`);
  if (w.endsWith('ied')) cands.push(`${w.slice(0, -3)}y`);
  if (w.endsWith('ing')) {
    const stem = w.slice(0, -3);
    cands.push(stem, `${stem}e`);
    if (stem.length > 2 && stem.at(-1) === stem.at(-2)) cands.push(stem.slice(0, -1));
  }
  if (w.endsWith('ed')) {
    const stem = w.slice(0, -2);
    // decided → decide trước decid; stopped → stop trước stopp
    if (stem.length > 2 && stem.at(-1) === stem.at(-2)) cands.push(stem.slice(0, -1));
    cands.push(w.slice(0, -1), stem);
  }
  if (w.endsWith('es')) cands.push(w.slice(0, -2));
  if (w.endsWith('s') && !w.endsWith('ss')) cands.push(w.slice(0, -1));
  for (const c of cands) if (c.length >= 3 && forms(c).has(w)) return c;
  return w;
}

const isLight = (w: string) => LIGHT.includes(lemmaOf(w));

/** Chuẩn hoá chuỗi chữ thành cụm: động từ đầu về dạng gốc, đại từ tân ngữ thành sb/sth */
export function normalizeChunk(words: readonly string[]): string {
  const low = words.map((w) => w.toLowerCase());
  return low
    .map((w, i) => {
      if (i === 0) return lemmaOf(w);
      const prev = low[i - 1] ?? '';
      if (PRONOUN[w] && (PREPS.has(prev) || i === 1)) return PRONOUN[w];
      return w;
    })
    .join(' ');
}

/**
 * Gợi ý cụm cho đoạn [selStart, selEnd) (vị trí ký tự) trong câu.
 * Thứ tự: cụm thư viện chứa chữ được chọn (dài nhất trước) → luật tách cụm → nguyên chữ được chọn.
 */
export function suggestChunks(
  sentence: string,
  selStart: number,
  selEnd: number,
  library: readonly SuggestSource[] = [],
  max = 4,
): Suggestion[] {
  const map = tokenToWord(sentence);
  if (!map) return [];
  const { words, owner } = map;
  const picked = words.flatMap((w, i) => (w.end > selStart && w.start < selEnd ? [i] : []));
  if (picked.length === 0) return [];
  const first = picked[0] as number;
  const last = picked.at(-1) as number;
  const text = (a: number, b: number) => words.slice(a, b + 1).map((w) => w.text);
  const out: Suggestion[] = [];
  const add = (s: Suggestion) => {
    if (!out.some((o) => o.chunk.toLowerCase() === s.chunk.toLowerCase())) out.push(s);
  };

  // 1) Thư viện: mẫu match khớp câu và phủ chữ được chọn
  const hits: { s: SuggestSource; len: number }[] = [];
  for (const s of library) {
    const m = findMatch(sentence, s.match);
    if (!m) continue;
    const a = owner[m.start] ?? -1;
    const b = owner[m.end - 1] ?? -1;
    if (a <= last && b >= first) hits.push({ s, len: b - a });
  }
  hits.sort((x, y) => y.len - x.len);
  for (const h of hits) add({ chunk: h.s.chunk, libraryId: h.s.id, from: 'library' });

  // 2) Luật
  const low = (i: number) => words[i]?.text.toLowerCase() ?? '';
  let a = first;
  let b = last;
  // Động từ nhẹ đứng ngay trước (bỏ qua mạo từ): "made | a decision" → make a decision
  if (!isLight(low(a))) {
    let k = a - 1;
    while (k >= 0 && DETS.has(low(k)) && k > a - 3) k--;
    if (k >= 0 && isLight(low(k))) a = k;
  }
  // Động từ nhẹ + (mạo từ/tính từ) + danh từ: kéo tới trước giới từ, tối đa 4 chữ
  if (isLight(low(a)) && b === a) {
    let k = a + 1;
    while (k < words.length && k <= a + 4 && !PREPS.has(low(k))) k++;
    if (k > a + 1) b = Math.min(k - 1, words.length - 1);
  }
  // Giới từ / tiểu từ theo sau: deal with, responsible for, increase in, carry out
  const preps: number[] = [];
  let k = b + 1;
  while (k < words.length && PREPS.has(low(k)) && preps.length < 2) preps.push(k++);
  if (preps.length) {
    const end = preps.at(-1) as number;
    // Có tân ngữ là đại từ thì giữ dạng "sb/sth" cho rõ khung
    const obj = PRONOUN[low(end + 1)];
    add({ chunk: normalizeChunk(text(a, end)) + (obj ? ` ${obj}` : ''), from: 'rule' });
    add({ chunk: normalizeChunk(text(a, end)), from: 'rule' });
  }
  if (a !== first || b !== last) add({ chunk: normalizeChunk(text(a, b)), from: 'rule' });

  // 3) Nguyên chữ được chọn — chỉ khi là cụm ngắn. Bôi cả đoạn dài thì bản viết thường, mất số và
  // dấu câu ("as of late the united states…") chỉ gây rối; nơi gọi đã thêm nguyên văn phần bôi đen.
  if (last - first < 6) add({ chunk: text(first, last).join(' ').toLowerCase(), from: 'selection' });
  return out.slice(0, max);
}
