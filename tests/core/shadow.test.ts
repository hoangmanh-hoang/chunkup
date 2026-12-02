import { describe, expect, it } from 'vitest';
import {
  align,
  isNear,
  passed,
  pickAudioToDrop,
  practiceSteps,
  score,
  sentenceKey,
  words,
} from '../../src/core/shadow';

const REF = 'We need to make some adjustments to the schedule.';
const kinds = (r: string, h: string) => align(r, h).map((o) => `${o.kind}:${o.ref ?? ''}>${o.hyp ?? ''}`);

describe('so khớp từng từ', () => {
  it('chuẩn hoá từ', () => {
    expect(words("We don't | make it, OK?")).toEqual(['we', "don't", 'make', 'it', 'ok']);
    expect(sentenceKey('Hello,  world!')).toBe('hello world');
  });
  it('đọc đúng → 100%', () => {
    expect(score(align(REF, 'we need to make some adjustments to the schedule'))).toBe(100);
  });
  it('đọc thiếu từ (ví dụ docs/05): thiếu "some", "adjustment" thiếu s → 83%', () => {
    const ops = align(REF, 'We need to make adjustment to the schedule');
    expect(ops.find((o) => o.ref === 'some')?.kind).toBe('miss');
    expect(ops.find((o) => o.ref === 'adjustments')).toMatchObject({ kind: 'near', hyp: 'adjustment' });
    expect(score(ops)).toBe(83);
  });
  it('đọc sai từ → sub, điểm giảm', () => {
    const ops = align(REF, 'we need to take some adjustments to the schedule');
    expect(ops.find((o) => o.ref === 'make')).toMatchObject({ kind: 'sub', hyp: 'take' });
    expect(score(ops)).toBe(89);
  });
  it('nói thừa từ bị trừ nhẹ; không nói gì → 0', () => {
    expect(kinds('carry out', 'carry it out')).toEqual(['ok:carry>carry', 'extra:>it', 'ok:out>out']);
    expect(score(align('carry out', 'carry it out'))).toBe(75);
    expect(score(align(REF, ''))).toBe(0);
  });
  it('isNear chỉ cho từ dài', () => {
    expect(isNear('cat', 'cut')).toBe(false);
    expect(isNear('make', 'take')).toBe(false);
    expect(isNear('decided', 'decide')).toBe(true);
    expect(isNear('schedule', 'scheduled')).toBe(true);
  });
  it('đạt khi ≥ 80% trong 3 lượt đầu', () => {
    expect(passed([50, 70, 85])).toBe(true);
    expect(passed([50, 70, 75, 95])).toBe(false);
  });
  it('các bước: từng cụm rồi cả câu', () => {
    expect(practiceSteps('We need to | make some adjustments | to the schedule.')).toEqual([
      { text: 'We need to', whole: false },
      { text: 'make some adjustments', whole: false },
      { text: 'to the schedule.', whole: false },
      { text: 'We need to make some adjustments to the schedule.', whole: true },
    ]);
    expect(practiceSteps('Hello there.')).toEqual([{ text: 'Hello there.', whole: true }]);
  });
});

describe('trần 50 MB bản ghi âm', () => {
  const MB = 1024 * 1024;
  const rows = [
    { id: 'a', audioBytes: 20 * MB, updatedAt: '2026-01-01' },
    { id: 'b', audioBytes: 20 * MB, updatedAt: '2026-01-03' },
    { id: 'c', audioBytes: 20 * MB, updatedAt: '2026-01-02' },
  ];
  it('xoá cũ nhất trước tới khi ≤ trần', () => {
    expect(pickAudioToDrop(rows)).toEqual(['a']);
    expect(pickAudioToDrop(rows, 15 * MB)).toEqual(['a', 'c', 'b']);
    expect(pickAudioToDrop(rows, 15 * MB, 'b')).toEqual(['a', 'c']);
    expect(pickAudioToDrop(rows.slice(0, 2))).toEqual([]);
  });
});
