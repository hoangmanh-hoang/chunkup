import { describe, expect, it } from 'vitest';
import draft from '../../data/library/A-A2.json';
import seed from '../../data/seed/starter-sample.json';
import { checkChunk, unchunk } from '../../src/core/library/validate';

describe('Kiểm tra chất lượng cụm (cùng luật tools/validate_library.py)', () => {
  it.each([...seed, ...draft].map((e) => [e.id, e] as const))('%s đạt (Python cũng đạt)', (_id, e) => {
    expect(checkChunk(e)).toMatchObject({ ok: true });
  });

  const base = seed[0] as (typeof seed)[number];
  const bad = (patch: Record<string, unknown>) => checkChunk({ ...base, ...patch });
  it('câu ví dụ không chứa cụm', () => {
    const examples = [{ en: 'I like green tea very much.', vi: 'x' }, ...base.examples.slice(1)];
    expect(bad({ examples })).toMatchObject({ ok: false });
  });
  it('câu quá ngắn / quá dài', () => {
    const short = [{ en: 'Allow us to go.', vi: 'x' }, ...base.examples.slice(1)];
    const long = [{ en: `They allow us to ${'walk '.repeat(20)}home.`, vi: 'x' }, ...base.examples.slice(1)];
    expect(bad({ examples: short })).toMatchObject({ ok: false });
    expect(bad({ examples: long })).toMatchObject({ ok: false });
  });
  it('chunked lệch câu en; nhãn biến đổi trùng; mẫu match sai cú pháp; thiếu trường', () => {
    const ex = [{ ...base.examples[0], chunked: 'The boss | allows staff | to sing.' }, ...base.examples.slice(1)];
    expect(bad({ examples: ex })).toMatchObject({ ok: false });
    const v = base.variations[0];
    expect(bad({ variations: [v, v] })).toMatchObject({ ok: false });
    expect(bad({ match: ['allow [x] to'] })).toMatchObject({ ok: false });
    expect(bad({ chunk: undefined })).toMatchObject({ ok: false });
  });
  it('unchunk', () => {
    expect(unchunk('The manager |  allows staff | to go.')).toBe('The manager allows staff to go.');
  });
});
