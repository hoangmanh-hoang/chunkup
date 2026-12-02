// Dựng câu hỏi cho 3 loại thẻ (docs/03 mục 2.1, docs/07 mục 3.2) và chấm câu trả lời. Hàm thuần.
import { findMatch, parsePattern, tokenToWord } from '../chunks/match';
import { gradeCloze, gradeProduce, type Verdict } from '../grading';
import { chunkMeaning, chunkPattern, type Lang, noteMeaning } from '../lang';
import type { Example, Facet, LibraryChunk, Note, Topic, Variation } from '../types';

/** Nội dung học của một mục — gộp từ note và (nếu có) cụm thư viện gốc */
export interface StudyContent {
  chunk: string;
  meaningVi: string;
  pattern?: string;
  examples: Example[];
  variations: Variation[];
  match: string[];
  topics: string[];
  level?: string;
}

/** Từ khoá giữ chỗ trong tên cụm ("allow someone to do something") → phần tử của mini-ngôn ngữ match */
const PLACEHOLDER: Record<string, string> = {
  someone: '[1-3]',
  somebody: '[1-3]',
  something: '[1-3]',
  sb: '[1-3]',
  sth: '[1-3]',
  doing: '[V-ing]',
};

/** Cụm sổ tay không có mẫu match: tự suy ra một mẫu lỏng từ tên cụm */
export function derivePatterns(chunk: string): string[] {
  const words = chunk.toLowerCase().match(/[a-z]+(?:-[a-z]+)*/g) ?? [];
  const toks = words.map((w, i) => PLACEHOLDER[w] ?? (w === 'do' && words[i - 1] === 'to' ? '[V]' : w));
  // Gộp các chỗ trống liền nhau
  const merged = toks.filter((t, i) => !(t === '[1-3]' && toks[i - 1] === '[1-3]'));
  const p = merged.join(' ');
  try {
    parsePattern(p);
    return merged.some((t) => !t.startsWith('[')) ? [p] : [];
  } catch {
    return [];
  }
}

/** Chế độ English: bỏ câu dịch tiếng Việt (giữ khoá `vi` rỗng để kiểu dữ liệu không đổi) */
const stripVi = <T extends { vi: string }>(x: T, lang: Lang): T => (lang === 'en' ? { ...x, vi: '' } : x);

/** `meaningVi` = nghĩa hiển thị theo ngôn ngữ đang học (tên giữ nguyên để không phải đổi khắp nơi) */
export function contentFromLibrary(c: LibraryChunk, lang: Lang = 'vi'): StudyContent {
  return {
    chunk: c.chunk,
    meaningVi: chunkMeaning(c, lang),
    pattern: chunkPattern(c, lang),
    examples: c.examples.map((e) => stripVi({ ...e, origin: 'library' as const }, lang)),
    variations: c.variations.map((v) => stripVi(v, lang)),
    match: c.match,
    topics: c.topics,
    level: c.level,
  };
}

/** Note sổ tay (có thể kèm cụm thư viện gốc): câu của người dùng đứng trước câu thư viện */
export function contentFromNote(note: Note, lib?: LibraryChunk, lang: Lang = 'vi'): StudyContent {
  const base = lib ? contentFromLibrary(lib, lang) : undefined;
  const seen = new Set<string>();
  const examples = [...note.examples.map((e) => stripVi(e, lang)), ...(base?.examples ?? [])].filter((e) => {
    const k = e.en.trim().toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return {
    chunk: note.chunk,
    meaningVi: noteMeaning(note, lib, lang),
    pattern: note.pattern ?? base?.pattern,
    examples,
    variations: base?.variations ?? [],
    match: base?.match ?? derivePatterns(note.chunk),
    topics: base?.topics ?? note.tags,
    level: base?.level,
  };
}

// ---------------------------------------------------------------------------

export type Rng = () => number;

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

/** Xoay vòng câu ví dụ, không lặp câu của lượt trước; ưu tiên câu khớp mẫu (để tô/đục đúng cụm) */
export function pickExample(content: StudyContent, lastIdx: number | undefined): number {
  const n = content.examples.length;
  if (n === 0) return -1;
  for (let k = 1; k <= n; k++) {
    const i = ((lastIdx ?? -1) + k) % n;
    const ex = content.examples[i];
    if (n === 1 || i !== lastIdx) {
      if (ex && (content.match.length === 0 || findMatch(ex.en, content.match))) return i;
    }
  }
  return ((lastIdx ?? -1) + 1) % n;
}

interface Span {
  start: number;
  end: number;
}

/** Vị trí (ký tự) của cả cụm và của từng từ cố định trong câu gốc */
export function locateChunk(sentence: string, content: StudyContent): { whole: Span; words: Span[] } | null {
  const m = findMatch(sentence, content.match);
  const map = tokenToWord(sentence);
  if (m && map) {
    const owner = (t: number) => map.words[map.owner[t] ?? -1];
    const first = owner(m.start);
    const last = owner(m.end - 1);
    const words = [...new Set(m.words.map((t) => map.owner[t] ?? -1))]
      .map((i) => map.words[i])
      .filter((w) => w !== undefined)
      .map((w) => ({ start: w.start, end: w.end }));
    if (first && last && words.length) return { whole: { start: first.start, end: last.end }, words };
  }
  // Không có mẫu (hoặc lệch): tìm nguyên văn tên cụm trong câu
  const i = sentence.toLowerCase().indexOf(content.chunk.toLowerCase());
  if (i < 0) return null;
  const span = { start: i, end: i + content.chunk.length };
  return { whole: span, words: [span] };
}

export type Prompt =
  | {
      facet: 'recognize';
      exampleIdx: number;
      sentence: string;
      chunked?: string;
      highlight: Span | null;
      options: string[];
      answerIdx: number;
    }
  | {
      facet: 'cloze';
      exampleIdx: number;
      sentence: string;
      chunked?: string;
      vi: string;
      meaningVi: string;
      blanks: Span[];
      /** Các từ bị khuyết nối bằng dấu cách — đáp án chuẩn */
      answer: string;
      /** Biến thể nghe rồi điền: không hiện câu, chỉ phát âm thanh */
      listen: boolean;
    }
  | {
      facet: 'produce';
      exampleIdx: number;
      vi: string;
      pattern?: string;
      chunk: string;
      models: string[];
      match: string[];
    };

export interface DistractorSource {
  meaningVi: string;
  topics: readonly string[];
  level?: string;
}

/** 3 nghĩa nhiễu: ưu tiên cùng chủ đề + cùng cấp, rồi cùng chủ đề, rồi bất kỳ; không trùng nghĩa đúng */
export function pickDistractors(correct: StudyContent, pool: readonly DistractorSource[], rng: Rng, n = 3): string[] {
  const norm = (s: string) => s.trim().toLowerCase();
  const score = (d: DistractorSource) =>
    (d.topics.some((t) => correct.topics.includes(t)) ? 2 : 0) + (d.level && d.level === correct.level ? 1 : 0);
  const seen = new Set([norm(correct.meaningVi)]);
  const out: string[] = [];
  const ranked = shuffle(pool, rng).sort((a, b) => score(b) - score(a));
  for (const d of ranked) {
    if (out.length >= n) break;
    if (!d.meaningVi || seen.has(norm(d.meaningVi))) continue;
    seen.add(norm(d.meaningVi));
    out.push(d.meaningVi);
  }
  return out;
}

export interface PromptInput {
  facet: Facet;
  content: StudyContent;
  lastExampleIdx?: number;
  distractorPool: readonly DistractorSource[];
  rng: Rng;
}

export function buildPrompt({ facet, content, lastExampleIdx, distractorPool, rng }: PromptInput): Prompt {
  const exampleIdx = pickExample(content, lastExampleIdx);
  const ex = content.examples[exampleIdx];
  if (facet === 'produce' || !ex) {
    return {
      facet: 'produce',
      exampleIdx,
      // Không có câu dịch (chế độ English, hoặc câu tự lưu chưa dịch) thì đề bài là nghĩa của cụm
      vi: ex?.vi || content.meaningVi,
      pattern: content.pattern,
      chunk: content.chunk,
      models: content.examples.map((e) => e.en),
      match: content.match,
    };
  }
  const loc = locateChunk(ex.en, content);
  if (facet === 'recognize') {
    const options = shuffle([content.meaningVi, ...pickDistractors(content, distractorPool, rng)], rng);
    return {
      facet,
      exampleIdx,
      sentence: ex.en,
      chunked: ex.chunked,
      highlight: loc?.whole ?? null,
      options,
      answerIdx: options.indexOf(content.meaningVi),
    };
  }
  const blanks = loc?.words ?? [];
  return {
    facet: 'cloze',
    exampleIdx,
    sentence: ex.en,
    chunked: ex.chunked,
    vi: ex.vi,
    meaningVi: content.meaningVi,
    blanks,
    answer: blanks.map((b) => ex.en.slice(b.start, b.end)).join(' '),
    listen: rng() < 0.5,
  };
}

/** Câu có chỗ trống: "The manager ______ staff __ listen to music." */
export function blankedSentence(sentence: string, blanks: readonly Span[]): string {
  let out = '';
  let at = 0;
  for (const b of [...blanks].sort((x, y) => x.start - y.start)) {
    out += `${sentence.slice(at, b.start)}${'_'.repeat(Math.max(3, b.end - b.start))}`;
    at = b.end;
  }
  return out + sentence.slice(at);
}

/** Gợi ý tăng dần cho thẻ cloze: lần 1 chữ cái đầu, lần 2 nửa đầu mỗi từ */
export function clozeHint(answer: string, level: number): string {
  return answer
    .split(' ')
    .map((w) => {
      const keep = level <= 1 ? 1 : Math.ceil(w.length / 2);
      return w.slice(0, keep) + '·'.repeat(Math.max(0, w.length - keep));
    })
    .join(' ');
}

export function evaluate(prompt: Prompt, answer: string | number): Verdict {
  if (prompt.facet === 'recognize') return answer === prompt.answerIdx ? 'exact' : 'wrong';
  if (typeof answer !== 'string') return 'wrong';
  if (prompt.facet === 'cloze') return gradeCloze(answer, prompt.answer);
  return gradeProduce(answer, prompt.match, prompt.models);
}

/** Câu biến đổi để hiện sau khi lật thẻ (ưu tiên phủ định / bị động như docs/07 mục 3.2) */
export function variationsToShow(content: StudyContent, max = 2): Variation[] {
  const order = ['phủ định', 'bị động', 'câu hỏi', 'quá khứ'];
  // Nhãn ngoài danh sách ưu tiên xếp sau cùng (giữ thứ tự gốc nhờ sort ổn định)
  const rank = (label: string) => (order.includes(label) ? order.indexOf(label) : order.length);
  return [...content.variations].sort((a, b) => rank(a.label) - rank(b.label)).slice(0, max);
}

export type { Topic };
