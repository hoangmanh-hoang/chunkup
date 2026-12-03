import { describe, expect, it } from 'vitest';
import type { LookupRequest } from '../../src/core/lookup';
import {
  DEFAULT_PREFS,
  type FetchLike,
  freeTranslator,
  makeRemoteLookup,
  parseGoogle,
} from '../../src/services/lookup';

const NOW = new Date('2026-12-03T08:00:00.000Z');
const ok = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body });
const q = (url: string) => decodeURIComponent(new URL(url).searchParams.get('q') ?? '');

// Dạng trả về thật của Google (rút gọn từ một lần gọi thử)
const googleWord = [
  [['ước lượng', 'estimate', null, null, 10]],
  [
    ['noun', ['định giá', 'sự đánh giá']],
    ['verb', ['lượng giá']],
  ],
  'en',
];

describe('Dịch miễn phí (Google, dự phòng MyMemory)', () => {
  it('đọc bản dịch nhiều đoạn và nghĩa từ điển', () => {
    expect(parseGoogle(googleWord)).toEqual({ text: 'ước lượng', dict: ['định giá', 'sự đánh giá', 'lượng giá'] });
    expect(
      parseGoogle([
        [
          ['Câu một. ', 'One. '],
          ['Câu hai.', 'Two.'],
        ],
      ]),
    ).toEqual({ text: 'Câu một. Câu hai.', dict: [] });
    expect(parseGoogle(null)).toEqual({ text: '', dict: [] });
  });

  it('một từ: vài nghĩa từ điển + dịch câu', async () => {
    const fetch: FetchLike = async (url) =>
      q(url) === 'estimate' ? ok(googleWord) : ok([[[`VI(${q(url)})`, q(url)]]]);
    const req: LookupRequest = { text: 'estimate', sentence: 'They estimate the cost.', selStart: 5, selEnd: 13 };
    const r = await freeTranslator(fetch, req);
    expect(r.meaningVi).toEqual(['ước lượng', 'định giá', 'sự đánh giá', 'lượng giá']);
    expect(r.sentenceVi).toBe('VI(They estimate the cost.)');
  });

  it('Google lỗi thì sang MyMemory', async () => {
    const fetch: FetchLike = async (url) =>
      url.includes('googleapis')
        ? ok({}, 429)
        : ok({ responseStatus: 200, responseData: { translatedText: 'có ước tính' } });
    const req: LookupRequest = { text: 'has an estimated', sentence: 'has an estimated', selStart: 0, selEnd: 16 };
    expect(await freeTranslator(fetch, req)).toEqual({ meaningVi: ['có ước tính'], sentenceVi: 'có ước tính' });
  });

  it('makeRemoteLookup: mặc định dịch miễn phí; "Chỉ thư viện" thì không gửi đi và báo translatorOff', async () => {
    const calls: string[] = [];
    const fetch: FetchLike = async (url) => {
      calls.push(url);
      return url.includes('dictionaryapi') ? ok([], 404) : ok([[['có ước tính', 'x']]]);
    };
    const cache = { get: async () => undefined, set: async () => {} };
    const req: LookupRequest = { text: 'has an estimated', sentence: 'has an estimated', selStart: 0, selEnd: 16 };
    const free = makeRemoteLookup({ fetch, cache, prefs: async () => DEFAULT_PREFS, translator: async () => 'free' });
    const a = await free(req, NOW);
    expect(a.meaningVi).toEqual(['có ước tính']);
    expect(a.translatorOff).toBeUndefined();

    calls.length = 0;
    const off = makeRemoteLookup({
      fetch,
      cache,
      prefs: async () => DEFAULT_PREFS,
      translator: async () => 'libraryOnly',
    });
    const b = await off(req, NOW);
    expect(b.meaningVi).toEqual([]);
    expect(b.translatorOff).toBe(true);
    expect(calls.some((u) => u.includes('googleapis') || u.includes('mymemory'))).toBe(false);

    // Chế độ English: không dịch sang tiếng Việt, cũng không mời bật
    const c = await free({ ...req, lang: 'en' }, NOW);
    expect(c.meaningVi).toEqual([]);
    expect(c.translatorOff).toBeUndefined();
  });

  it('chọn Azure mà chưa có key thì vẫn dịch bằng nguồn miễn phí', async () => {
    const fetch: FetchLike = async (url) => (url.includes('dictionaryapi') ? ok([], 404) : ok([[['bản dịch', 'x']]]));
    const cache = { get: async () => undefined, set: async () => {} };
    const r = makeRemoteLookup({ fetch, cache, prefs: async () => DEFAULT_PREFS, translator: async () => 'azure' });
    const req: LookupRequest = { text: 'go on', sentence: 'go on', selStart: 0, selEnd: 5 };
    expect((await r(req, NOW)).meaningVi).toEqual(['bản dịch']);
  });

  it('kết quả cũ trong cache (chưa có cờ) vẫn hiện nút bật dịch', async () => {
    const req: LookupRequest = { text: 'enrolling', sentence: 'Enrolling and signing.', selStart: 0, selEnd: 9 };
    const store = new Map<string, unknown>([
      [
        `lk:free:enrolling|Enrolling and signing.`,
        { at: NOW.toISOString(), value: { senses: [], meaningVi: [], errors: [] } },
      ],
    ]);
    const cache = { get: async <T>(k: string) => store.get(k) as T | undefined, set: async () => {} };
    const off = makeRemoteLookup({
      fetch: async () => ok([]),
      cache,
      prefs: async () => DEFAULT_PREFS,
      translator: async () => 'libraryOnly',
    });
    const r = await off(req, NOW);
    expect(r.fromCache).toBe(true);
    expect(r.translatorOff).toBe(true);
  });
});
