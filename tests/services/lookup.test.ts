import { describe, expect, it } from 'vitest';
import type { LookupRequest } from '../../src/core/lookup';
import { DEFAULT_PREFS, type FetchLike, type KV, makeRemoteLookup } from '../../src/services/lookup';

const NOW = new Date('2026-12-02T08:00:00.000Z');
const req: LookupRequest = {
  text: 'adjustments',
  sentence: 'We made some adjustments to the schedule.',
  selStart: 13,
  selEnd: 24,
};
const ok = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body });

function setup(opts: { azure?: boolean; fail?: string } = {}) {
  const calls: string[] = [];
  const store = new Map<string, unknown>();
  const cache: KV = {
    get: async <T>(k: string) => store.get(k) as T | undefined,
    set: async (k, v) => {
      store.set(k, v);
    },
  };
  const fetch: FetchLike = async (url, init) => {
    calls.push(url.split('?')[0] ?? url);
    if (opts.fail && url.includes(opts.fail)) return ok({}, 500);
    if (url.includes('dictionaryapi'))
      return ok([{ phonetic: '/x/', meanings: [{ partOfSpeech: 'noun', definitions: [{ definition: 'a change' }] }] }]);
    if (url.includes('/dictionary/lookup')) return ok([{ translations: [{ displayTarget: 'sự điều chỉnh' }] }]);
    const body = JSON.parse(String(init?.body)) as { Text: string }[];
    return ok(body.map((b) => ({ translations: [{ text: `VI(${b.Text})` }] })));
  };
  const remote = makeRemoteLookup({
    fetch,
    cache,
    prefs: async () => ({ ...DEFAULT_PREFS, azureKey: opts.azure ? 'k' : '' }),
    translator: async () => (opts.azure ? 'azure' : 'libraryOnly'),
  });
  return { remote, calls, store };
}

describe('makeRemoteLookup', () => {
  it('chỉ thư viện: gọi từ điển miễn phí, không gọi Azure; lần 2 lấy từ cache', async () => {
    const { remote, calls } = setup();
    const a = await remote(req, NOW);
    expect(a).toMatchObject({ ipa: '/x/', meaningVi: [], fromCache: false, errors: [] });
    expect(calls).toEqual(['https://api.dictionaryapi.dev/api/v2/entries/en/adjustments']);
    const b = await remote(req, new Date(NOW.getTime() + 86_400_000));
    expect(b.fromCache).toBe(true);
    expect(calls).toHaveLength(1);
  });
  it('Azure: nghĩa từ điển song ngữ + dịch câu', async () => {
    const { remote, calls } = setup({ azure: true });
    const r = await remote(req, NOW);
    expect(r.meaningVi).toEqual(['sự điều chỉnh']);
    expect(r.sentenceVi).toBe(`VI(${req.sentence})`);
    expect(calls).toHaveLength(3);
  });
  it('nguồn lỗi: ghi lỗi, vẫn trả phần còn lại, KHÔNG cache', async () => {
    const { remote, store } = setup({ azure: true, fail: 'translate' });
    const r = await remote(req, NOW);
    expect(r.errors).toEqual(['Azure lỗi 500']);
    expect(r.ipa).toBe('/x/');
    expect(store.size).toBe(0);
  });
  it('cả câu dài thì không tra từ điển', async () => {
    const { remote, calls } = setup();
    await remote({ text: req.sentence, sentence: req.sentence, selStart: 0, selEnd: req.sentence.length }, NOW);
    expect(calls).toEqual([]);
  });
});
