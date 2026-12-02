import { describe, expect, it } from 'vitest';
import seed from '../../data/seed/starter-sample.json';
import { forms } from '../../src/core/chunks/match';
import {
  DEFAULT_MEDIAN_MS,
  gradeCloze,
  gradeProduce,
  isSmallTypo,
  lemmasOf,
  lengthFactor,
  levenshtein,
  medianMs,
  normalize,
  ratingFor,
  sameLemma,
  tokenF1,
} from '../../src/core/grading';

describe('Chuẩn hoá (docs/03 mục 3, bước 1)', () => {
  it('chữ thường, bỏ dấu câu, gộp khoảng trắng, mở rộng viết tắt', () => {
    expect(normalize("  Don't   ALLOW them,   please! ")).toBe('do not allow them please');
    expect(normalize('It’s worth it.')).toBe('it is worth it');
  });
});

describe('Dạng từ theo lemma (bước 2)', () => {
  it.each([
    ['allows', 'allow'],
    ['allowed', 'allow'],
    ['allowing', 'allow'],
    ['studies', 'study'],
    ['studied', 'study'],
    ['stopped', 'stop'],
    ['running', 'run'],
    ['made', 'make'],
    ['took', 'take'],
    ['taken', 'take'],
    ['decided', 'decide'],
    ['deciding', 'decide'],
    ['watches', 'watch'],
  ])('%s → %s', (word, lemma) => {
    expect(lemmasOf(word)).toContain(lemma);
  });
  it('mọi dạng do forms() sinh ra đều quay về đúng lemma', () => {
    const lemmas = [...new Set(seed.map((e) => e.headword.split(' ')[0] ?? ''))].filter((w) => /^[a-z]+$/.test(w));
    for (const lemma of lemmas) for (const f of forms(lemma)) expect(lemmasOf(f), `${f} → ${lemma}`).toContain(lemma);
  });
  it('khác từ thì không cùng lemma', () => {
    expect(sameLemma('allows', 'allowed')).toBe(true);
    expect(sameLemma('made', 'makes')).toBe(true);
    expect(sameLemma('allow', 'follow')).toBe(false);
    expect(sameLemma('take', 'make')).toBe(false);
  });
});

describe('Lỗi gõ nhỏ (bước 3)', () => {
  it('Levenshtein', () => {
    expect(levenshtein('kitten', 'sitting')).toBe(3);
    expect(levenshtein('', 'abc')).toBe(3);
    expect(levenshtein('same', 'same')).toBe(0);
  });
  it('≤ 1 với từ ≤ 6 ký tự, ≤ 2 với từ dài hơn', () => {
    expect(isSmallTypo('alow', 'allow')).toBe(true);
    expect(isSmallTypo('alo', 'allow')).toBe(false);
    expect(isSmallTypo('decison', 'decision')).toBe(true);
    expect(isSmallTypo('desicoin', 'decision')).toBe(false);
    expect(isSmallTypo('desision', 'decision')).toBe(true);
  });
});

describe('Chấm thẻ cloze', () => {
  it.each([
    ['allows staff to', 'allows staff to', 'exact'],
    ['Allows  staff to.', 'allows staff to', 'exact'],
    ['allowed staff to', 'allows staff to', 'form'],
    ['alows staff to', 'allows staff to', 'typo'],
    ['let staff to', 'allows staff to', 'wrong'],
    ['allows staff', 'allows staff to', 'wrong'],
    ['', 'allows staff to', 'wrong'],
    ["doesn't allow", 'does not allow', 'exact'],
  ] as const)('"%s" so với "%s" → %s', (answer, expected, verdict) => {
    expect(gradeCloze(answer, expected)).toBe(verdict);
  });
});

describe('Chấm thẻ produce (bước 4)', () => {
  const allow = seed[0];
  if (!allow) throw new Error('thiếu seed');
  const models = allow.examples.map((x) => x.en);
  it('có khung + giống câu mẫu → đạt', () => {
    expect(gradeProduce('The manager allows staff to listen to music.', allow.match, models)).toBe('exact');
    expect(gradeProduce('The manager allows the staff to listen to music.', allow.match, models)).toBe('form');
  });
  it('có khung nhưng là câu khác hẳn → không chắc, để người học tự chọn', () => {
    expect(gradeProduce('My boss allowed us to leave early yesterday.', allow.match, models)).toBe('uncertain');
  });
  it('thiếu khung (dùng "lets" thay "allow") nhưng giống câu mẫu → không chắc', () => {
    expect(gradeProduce('The manager lets staff listen to music.', allow.match, models)).toBe('uncertain');
  });
  it('giới hạn đã biết: mẫu match lỏng nên quên "to" sau tân ngữ vẫn lọt (giống bản Python)', () => {
    expect(gradeProduce('The manager allows staff listen to music.', allow.match, models)).toBe('form');
  });
  it('không khung, không giống → sai', () => {
    expect(gradeProduce('I like coffee.', allow.match, models)).toBe('wrong');
    expect(gradeProduce('', allow.match, models)).toBe('wrong');
  });
  it('sát ngưỡng F1 = 0.6', () => {
    const answer = 'allow me to go w one two three four five';
    // 6/10 từ chung → F1 = 0.6 → đạt; 5/10 → 0.5 → không chắc
    expect(gradeProduce(answer, ['allow [1-3] to [V]'], ['allow me to go w one x y z q'])).toBe('form');
    expect(gradeProduce(answer, ['allow [1-3] to [V]'], ['allow me to go w x y z q r'])).toBe('uncertain');
  });
  it('token F1', () => {
    expect(tokenF1('a b c d', 'a b c d')).toBe(1);
    expect(tokenF1('a b', 'c d')).toBe(0);
    expect(tokenF1('a b c d', 'a b x y')).toBeCloseTo(0.5, 6);
    expect(tokenF1('the the', 'the')).toBeCloseTo(2 / 3, 6);
  });
});

describe('Trung vị thời gian theo kỹ năng', () => {
  it('ít hơn 10 câu đúng: dùng ước lượng ban đầu', () => {
    expect(medianMs('cloze', [1000, 2000])).toBe(DEFAULT_MEDIAN_MS.cloze);
  });
  it('9 câu vẫn dùng ước lượng, 10 câu thì dùng trung vị thật', () => {
    expect(medianMs('produce', Array(9).fill(1000))).toBe(DEFAULT_MEDIAN_MS.produce);
    expect(medianMs('produce', Array(10).fill(1000))).toBe(1000);
  });
  it('đủ dữ liệu: trung vị của 100 câu gần nhất', () => {
    const old = Array(100).fill(80_000);
    const recent = Array.from({ length: 100 }, (_, i) => 1000 + i * 100);
    expect(medianMs('recognize', [...old, ...recent])).toBe((5900 + 6000) / 2);
    expect(
      medianMs(
        'recognize',
        Array.from({ length: 11 }, (_, i) => (i + 1) * 1000),
      ),
    ).toBe(6000);
  });
  it('bỏ lượt quá 90 giây (bị gián đoạn) khỏi trung vị', () => {
    expect(medianMs('cloze', [...Array(10).fill(5000), ...Array(20).fill(120_000)])).toBe(5000);
  });
});

describe('Chuẩn hoá theo độ dài câu', () => {
  it('câu 10 từ = 1; giới hạn 0,6–1,8', () => {
    expect(lengthFactor('one two three four five six seven eight nine ten')).toBe(1);
    expect(lengthFactor('Hi there.')).toBe(0.6);
    expect(lengthFactor(Array(40).fill('word').join(' '))).toBe(1.8);
  });
});

describe('Đổi kết quả thành điểm (docs/03 mục 3, chỉnh theo nghiên cứu 2026-12-02)', () => {
  // Thẻ nhận diện đã bền: đủ điều kiện Easy theo tốc độ
  const base = {
    verdict: 'exact',
    facet: 'recognize',
    hints: 0,
    durationMs: 6000,
    medianMs: 6000,
    stability: 10,
    state: 2,
  } as const;
  it.each([
    ['sai → Again', { verdict: 'wrong' }, 1],
    ['đúng, tốc độ thường → Good', {}, 3],
    ['xem gợi ý → Hard', { hints: 1 }, 2],
    ['gõ nhầm nhẹ → Hard', { verdict: 'typo' }, 2],
    ['sai dạng từ → Hard', { verdict: 'form' }, 2],
    ['chậm hơn 2,5× → Hard', { durationMs: 15_001 }, 2],
    ['đúng 2,5× vẫn Good (trước đây 2× đã thành Hard)', { durationMs: 15_000 }, 3],
    ['câu dài (hệ số 1,8): 20 giây vẫn Good', { durationMs: 20_000, lengthFactor: 1.8 }, 3],
    ['quá 90 giây: không dùng thời gian → Good', { durationMs: 91_000 }, 3],
    ['rời tab giữa chừng: không dùng thời gian → Good', { durationMs: 40_000, timeValid: false }, 3],
    ['nhanh hơn 0,5× → Easy', { durationMs: 2999 }, 4],
    ['nhanh nhưng S < 7 ngày → Good', { durationMs: 2999, stability: 6.9 }, 3],
    ['nhanh nhưng đang học lại (vừa quên) → Good', { durationMs: 2999, state: 3 }, 3],
    ['nhanh ở thẻ điền cụm → Good (không bao giờ Easy theo tốc độ)', { durationMs: 2999, facet: 'cloze' }, 3],
    ['nhanh ở thẻ tự viết → Good', { durationMs: 2999, facet: 'produce' }, 3],
    ['nhanh nhưng có gợi ý → Hard', { durationMs: 2999, hints: 1 }, 2],
    ['sai mà nhanh vẫn Again', { verdict: 'wrong', durationMs: 100 }, 1],
  ] as const)('%s', (_n, patch, rating) => {
    expect(ratingFor({ ...base, ...patch })).toBe(rating);
  });
});
