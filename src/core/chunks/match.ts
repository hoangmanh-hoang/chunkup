// Mini-ngôn ngữ `match` (docs/04 mục 3), chuyển 1–1 từ tools/validate_library.py.
// PHẢI cho cùng kết quả với bản Python: tests/core/match.test.ts so với tests/fixtures/match-python.json
// (sinh lại bằng: python tools/xuat_match_fixture.py). Sửa luật ở đây thì sửa cả bên Python.

/** Động từ bất quy tắc hay gặp. Thêm từ mới thì thêm ở CẢ HAI nơi (đây và IRREGULAR trong Python). */
export const IRREGULAR: Record<string, readonly string[]> = {
  be: ['be', 'am', 'is', 'are', 'was', 'were', 'been', 'being'],
  have: ['have', 'has', 'had', 'having'],
  do: ['do', 'does', 'did', 'done', 'doing'],
  take: ['take', 'takes', 'took', 'taken', 'taking'],
  make: ['make', 'makes', 'made', 'making'],
  deal: ['deal', 'deals', 'dealt', 'dealing'],
  pay: ['pay', 'pays', 'paid', 'paying'],
  meet: ['meet', 'meets', 'met', 'meeting'],
  get: ['get', 'gets', 'got', 'gotten', 'getting'],
  go: ['go', 'goes', 'went', 'gone', 'going'],
  keep: ['keep', 'keeps', 'kept', 'keeping'],
  hold: ['hold', 'holds', 'held', 'holding'],
  give: ['give', 'gives', 'gave', 'given', 'giving'],
  bring: ['bring', 'brings', 'brought', 'bringing'],
  think: ['think', 'thinks', 'thought', 'thinking'],
  spend: ['spend', 'spends', 'spent', 'spending'],
  lead: ['lead', 'leads', 'led', 'leading'],
  run: ['run', 'runs', 'ran', 'running'],
  set: ['set', 'sets', 'setting'],
  put: ['put', 'puts', 'putting'],
  find: ['find', 'finds', 'found', 'finding'],
  come: ['come', 'comes', 'came', 'coming'],
  build: ['build', 'builds', 'built', 'building'],
  draw: ['draw', 'draws', 'drew', 'drawn', 'drawing'],
  catch: ['catch', 'catches', 'caught', 'catching'],
  lose: ['lose', 'loses', 'lost', 'losing'],
  tell: ['tell', 'tells', 'told', 'telling'],
  forget: ['forget', 'forgets', 'forgot', 'forgotten', 'forgetting'],
  show: ['show', 'shows', 'showed', 'shown', 'showing'],
  feel: ['feel', 'feels', 'felt', 'feeling'],
  let: ['let', 'lets', 'letting'],
  say: ['say', 'says', 'said', 'saying'],
  know: ['know', 'knows', 'knew', 'known', 'knowing'],
  learn: ['learn', 'learns', 'learned', 'learnt', 'learning'],
  wake: ['wake', 'wakes', 'woke', 'woken', 'waking'],
  grow: ['grow', 'grows', 'grew', 'grown', 'growing'],
  sit: ['sit', 'sits', 'sat', 'sitting'],
  write: ['write', 'writes', 'wrote', 'written', 'writing'],
  throw: ['throw', 'throws', 'threw', 'thrown', 'throwing'],
  hear: ['hear', 'hears', 'heard', 'hearing'],
  break: ['break', 'breaks', 'broke', 'broken', 'breaking'],
  hang: ['hang', 'hangs', 'hung', 'hanged', 'hanging'],
  buy: ['buy', 'buys', 'bought', 'buying'],
  sell: ['sell', 'sells', 'sold', 'selling'],
  teach: ['teach', 'teaches', 'taught', 'teaching'],
  speak: ['speak', 'speaks', 'spoke', 'spoken', 'speaking'],
  understand: ['understand', 'understands', 'understood', 'understanding'],
  choose: ['choose', 'chooses', 'chose', 'chosen', 'choosing'],
  drive: ['drive', 'drives', 'drove', 'driven', 'driving'],
  eat: ['eat', 'eats', 'ate', 'eaten', 'eating'],
  drink: ['drink', 'drinks', 'drank', 'drunk', 'drinking'],
  begin: ['begin', 'begins', 'began', 'begun', 'beginning'],
  fall: ['fall', 'falls', 'fell', 'fallen', 'falling'],
  fly: ['fly', 'flies', 'flew', 'flown', 'flying'],
  leave: ['leave', 'leaves', 'left', 'leaving'],
  lend: ['lend', 'lends', 'lent', 'lending'],
  mean: ['mean', 'means', 'meant', 'meaning'],
  send: ['send', 'sends', 'sent', 'sending'],
  stand: ['stand', 'stands', 'stood', 'standing'],
  wear: ['wear', 'wears', 'wore', 'worn', 'wearing'],
  win: ['win', 'wins', 'won', 'winning'],
  sleep: ['sleep', 'sleeps', 'slept', 'sleeping'],
  become: ['become', 'becomes', 'became', 'becoming'],
  forgive: ['forgive', 'forgives', 'forgave', 'forgiven', 'forgiving'],
  see: ['see', 'sees', 'saw', 'seen', 'seeing'],
  rise: ['rise', 'rises', 'rose', 'risen', 'rising'],
  cut: ['cut', 'cuts', 'cutting'],
  hurt: ['hurt', 'hurts', 'hurting'],
  cost: ['cost', 'costs', 'costing'],
  shut: ['shut', 'shuts', 'shutting'],
  read: ['read', 'reads', 'reading'],
  feed: ['feed', 'feeds', 'fed', 'feeding'],
  fight: ['fight', 'fights', 'fought', 'fighting'],
  forbid: ['forbid', 'forbids', 'forbade', 'forbidden', 'forbidding'],
  ride: ['ride', 'rides', 'rode', 'ridden', 'riding'],
  steal: ['steal', 'steals', 'stole', 'stolen', 'stealing'],
  swim: ['swim', 'swims', 'swam', 'swum', 'swimming'],
  tear: ['tear', 'tears', 'tore', 'torn', 'tearing'],
  light: ['light', 'lights', 'lit', 'lighted', 'lighting'],
  sink: ['sink', 'sinks', 'sank', 'sunk', 'sinking'],
};

const VOWELS = new Set('aeiou');
const isVowel = (ch: string | undefined) => ch !== undefined && VOWELS.has(ch);
const formsCache = new Map<string, ReadonlySet<string>>();

/** Các dạng có thể gặp của một lemma: số nhiều/ngôi 3, -ed, -ing (giống hệt forms() bên Python) */
export function forms(lemma: string): ReadonlySet<string> {
  const hit = formsCache.get(lemma);
  if (hit) return hit;
  const irregular = IRREGULAR[lemma];
  const f = new Set<string>(irregular && irregular.length > 0 ? irregular : [lemma]);
  if (!irregular) {
    const last = lemma.at(-1);
    const consonantY = lemma.length > 2 && last === 'y' && !isVowel(lemma.at(-2));
    if (/(s|x|z|ch|sh)$/.test(lemma)) f.add(`${lemma}es`);
    else if (consonantY) f.add(`${lemma.slice(0, -1)}ies`);
    else f.add(`${lemma}s`);

    if (last === 'e') {
      f.add(`${lemma}d`);
      f.add(`${lemma.slice(0, -1)}ing`);
    } else if (consonantY) {
      f.add(`${lemma.slice(0, -1)}ied`);
      f.add(`${lemma}ing`);
    } else {
      f.add(`${lemma}ed`);
      f.add(`${lemma}ing`);
      // Gấp đôi phụ âm cuối kiểu stop → stopped (phụ âm–nguyên âm–phụ âm)
      if (
        lemma.length >= 3 &&
        last !== undefined &&
        !isVowel(last) &&
        !'wxy'.includes(last) &&
        isVowel(lemma.at(-2)) &&
        !isVowel(lemma.at(-3))
      ) {
        f.add(`${lemma}${last}ed`);
        f.add(`${lemma}${last}ing`);
      }
    }
  }
  formsCache.set(lemma, f);
  return f;
}

/** Chữ thường, mở rộng viết tắt, bỏ sở hữu cách, tách thành từ (giống tokenize() bên Python) */
export function tokenize(sentence: string): string[] {
  let s = sentence.toLowerCase().replaceAll('\u2019', "'");
  s = s.replace(/\b(it|that|there|he|she|what|who|where|here)'s\b/g, '$1 is');
  s = s.replaceAll("can't", 'can not').replaceAll("won't", 'will not');
  for (const [a, b] of [
    ["n't", ' not'],
    ["'re", ' are'],
    ["'m", ' am'],
    ["'ll", ' will'],
    ["'ve", ' have'],
    ["'d", ' would'],
  ] as const) {
    s = s.replaceAll(a, b);
  }
  s = s.replace(/'s\b/g, ''); // customer's → customer
  return s.match(/[a-z]+(?:-[a-z]+)*/g) ?? [];
}

const DETERMINERS = new Set([
  'the',
  'a',
  'an',
  'this',
  'that',
  'these',
  'those',
  'my',
  'your',
  'his',
  'her',
  'our',
  'their',
  'its',
]);

export type PatternToken =
  | { kind: 'gap'; min: number; max: number }
  | { kind: 'V' }
  | { kind: 'VING' }
  | { kind: 'N' }
  | { kind: 'word'; lemma: string };

export function parsePattern(p: string): PatternToken[] {
  return p
    .split(/\s+/)
    .filter(Boolean)
    .map((tok): PatternToken => {
      const gap = /^\[(\d+)-(\d+)\]$/.exec(tok);
      if (gap) return { kind: 'gap', min: Number(gap[1]), max: Number(gap[2]) };
      if (tok === '[V]') return { kind: 'V' };
      if (tok === '[V-ing]') return { kind: 'VING' };
      if (tok === '[N]') return { kind: 'N' };
      if (/^[a-z]+(?:-[a-z]+)*$/.test(tok)) return { kind: 'word', lemma: tok };
      throw new Error(`mẫu match không hợp lệ: '${tok}' trong '${p}'`);
    });
}

/**
 * Khớp mẫu bắt đầu tại từ thứ ti; trả vị trí kết thúc (không gồm) hoặc -1.
 * `words` (nếu có) nhận chỉ số các từ khớp với từ cố định của mẫu (allow, to...) — dùng để đục lỗ thẻ cloze.
 * Thứ tự thử giống hệt bản Python nên kết quả khớp/không khớp không đổi.
 */
function matchAt(pat: PatternToken[], toks: string[], pi: number, ti: number, words?: number[]): number {
  if (pi === pat.length) return ti;
  const t = pat[pi];
  if (!t) return -1;
  if (t.kind === 'gap' || t.kind === 'N') {
    const [lo, hi] = t.kind === 'gap' ? [t.min, t.max] : [1, 4]; // [N]: cụm danh từ 1–4 từ (kiểm tra lỏng)
    for (let k = lo; k <= hi; k++) {
      if (ti + k > toks.length) break;
      const end = matchAt(pat, toks, pi + 1, ti + k, words);
      if (end >= 0) return end;
    }
    return -1;
  }
  const tok = toks[ti];
  if (tok === undefined) return -1;
  const ok =
    t.kind === 'word'
      ? forms(t.lemma).has(tok)
      : t.kind === 'V'
        ? !DETERMINERS.has(tok)
        : tok.endsWith('ing') && tok.length > 4;
  if (!ok) return -1;
  const mark = words?.length ?? 0;
  if (t.kind === 'word') words?.push(ti);
  const end = matchAt(pat, toks, pi + 1, ti + 1, words);
  // Nhánh này không khớp → bỏ các từ vừa ghi để thử nhánh khác
  if (end < 0 && words) words.length = mark;
  return end;
}

export interface MatchSpan {
  /** Chỉ số mẫu khớp trong mảng patterns */
  pattern: number;
  /** Khoảng từ [start, end) trên tokenize(sentence) */
  start: number;
  end: number;
  /** Chỉ số (trên tokenize) các từ cố định của khung cụm, theo thứ tự */
  words: number[];
}

/** Vị trí khớp đầu tiên (mẫu trước, vị trí sau — cùng thứ tự duyệt như Python) */
export function findMatch(sentence: string, patterns: readonly string[]): MatchSpan | null {
  const toks = tokenize(sentence);
  for (const [pi, p] of patterns.entries()) {
    const pat = parsePattern(p);
    for (let i = 0; i < toks.length; i++) {
      const words: number[] = [];
      const end = matchAt(pat, toks, 0, i, words);
      if (end >= 0) return { pattern: pi, start: i, end, words };
    }
  }
  return null;
}

export const sentenceMatches = (sentence: string, patterns: readonly string[]): boolean =>
  findMatch(sentence, patterns) !== null;

export interface SourceWord {
  /** Chữ gốc trong câu (giữ hoa/thường, dấu nháy) */
  text: string;
  start: number;
  end: number;
  /** Các token tokenize() sinh ra từ chữ này ("didn't" → ["did", "not"]) */
  tokens: string[];
}

/** Tách câu gốc thành từng chữ kèm vị trí, để đổi chỉ số token (tokenize) về vị trí trong câu gốc */
export function sourceWords(sentence: string): SourceWord[] {
  const out: SourceWord[] = [];
  for (const m of sentence.matchAll(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)) {
    out.push({ text: m[0], start: m.index ?? 0, end: (m.index ?? 0) + m[0].length, tokens: tokenize(m[0]) });
  }
  return out;
}

/** Chỉ số token → chữ gốc chứa nó (null nếu ánh xạ lệch, ví dụ dấu câu lạ) */
export function tokenToWord(sentence: string): { words: SourceWord[]; owner: number[] } | null {
  const words = sourceWords(sentence);
  const owner: number[] = [];
  for (const [i, w] of words.entries()) for (const _ of w.tokens) owner.push(i);
  return owner.length === tokenize(sentence).length ? { words, owner } : null;
}
