import { describe, expect, it } from 'vitest';
import { createSounds, DUCK_FACTOR, SOUNDS } from '../../src/services/sounds';

describe('Bảng âm đúng docs/06 mục 5', () => {
  const hz = (n: keyof typeof SOUNDS) => SOUNDS[n].map((t) => Math.round(t.freq));
  it('tần số từng âm', () => {
    expect(hz('correct')).toEqual([1047, 1319]);
    expect(hz('easy')).toEqual([1047, 1319, 1568]);
    expect(hz('wrong')).toEqual([196]);
    expect(hz('levelUp')).toEqual([523, 659, 784, 1047]);
    expect(hz('sessionDone')).toEqual([523, 784, 1047]);
    expect(hz('mastered')).toEqual([1568, 2093]);
  });
  it('thời lượng: ting 80 ms/nốt, bụp 120 ms triangle, hợp âm rải 90 ms/nốt', () => {
    expect(SOUNDS.correct.every((t) => t.dur === 0.08 && t.wave === 'sine')).toBe(true);
    expect(SOUNDS.wrong[0]).toMatchObject({ dur: 0.12, wave: 'triangle' });
    expect(SOUNDS.levelUp.map((t) => t.at)).toEqual([0, 0.09, 0.18, 0.27]);
  });
  it('mọi âm ngắn dưới 1 giây', () => {
    for (const tones of Object.values(SOUNDS)) expect(Math.max(...tones.map((t) => t.at + t.dur))).toBeLessThan(1);
  });
});

/** AudioContext giả: ghi lại mức âm lượng đỉnh của từng nốt */
function fakeCtx() {
  const peaks: number[] = [];
  let made = 0;
  const ctx = {
    state: 'running',
    currentTime: 0,
    destination: {},
    resume: async () => {},
    createOscillator: () => ({ type: '', frequency: { value: 0 }, connect: (g: unknown) => g, start() {}, stop() {} }),
    createGain: () => {
      // Lần "ramp" đầu tiên của mỗi nốt là mức đỉnh; lần sau là tắt dần
      let first = true;
      return {
        gain: {
          setValueAtTime() {},
          exponentialRampToValueAtTime(v: number) {
            if (first) peaks.push(v);
            first = false;
          },
        },
        connect: () => ({}),
      };
    },
  };
  const make = () => {
    made++;
    return ctx as unknown as AudioContext;
  };
  return { make, peaks, made: () => made };
}

describe('Phát âm', () => {
  it('âm lượng mặc định 0.4; hạ còn 30% khi giọng đọc đang phát', () => {
    const f = fakeCtx();
    const s = createSounds(f.make);
    s.play('wrong');
    s.setDucked(true);
    s.play('wrong');
    expect(f.peaks[0]).toBeCloseTo(0.4 * 0.9, 6);
    expect(f.peaks[1]).toBeCloseTo(0.4 * 0.9 * DUCK_FACTOR, 6);
  });
  it('tắt âm thì không tạo AudioContext, không phát gì', () => {
    const f = fakeCtx();
    const s = createSounds(f.make);
    s.configure({ enabled: false, volume: 0.4 });
    s.play('correct');
    expect(f.made()).toBe(0);
  });
  it('chỉ tạo một AudioContext dù phát nhiều lần', () => {
    const f = fakeCtx();
    const s = createSounds(f.make);
    s.play('correct');
    s.play('easy');
    expect(f.made()).toBe(1);
    expect(f.peaks).toHaveLength(5);
  });
});
