import { describe, expect, it } from 'vitest';
import { failRequeueGap, learningRequeueGap, MAX_FAILS_PER_DAY } from '../../src/core/session/requeue';

const lo = () => 0;
const hi = () => 0.999;

describe('Giới hạn sai trong ngày (đề xuất #4)', () => {
  it('lần sai 1: chèn lại sau 3–5 thẻ', () => {
    expect([failRequeueGap(1, lo), failRequeueGap(1, hi)]).toEqual([3, 5]);
  });
  it('lần sai 2: giãn ra 8–12 thẻ', () => {
    expect([failRequeueGap(2, lo), failRequeueGap(2, hi)]).toEqual([8, 12]);
  });
  it('lần sai 3 trở đi: để mai', () => {
    expect(MAX_FAILS_PER_DAY).toBe(3);
    expect(failRequeueGap(3, lo)).toBeNull();
    expect(failRequeueGap(7, hi)).toBeNull();
  });
  it('thẻ đúng nhưng còn bước học: 3–5 thẻ', () => {
    expect([learningRequeueGap(lo), learningRequeueGap(hi)]).toEqual([3, 5]);
  });
});
