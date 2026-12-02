// 6 âm hiệu ứng tổng hợp bằng Web Audio (docs/06 mục 5): tự tạo nên không lo bản quyền, không cần file.
// Chỉ chạy ở trang có giao diện (service worker không phát âm thanh được).

export type SoundName = 'correct' | 'easy' | 'wrong' | 'levelUp' | 'sessionDone' | 'mastered';

interface Tone {
  /** Tần số (Hz) */
  freq: number;
  /** Bắt đầu sau (giây) */
  at: number;
  /** Kéo dài (giây) */
  dur: number;
  wave: OscillatorType;
  gain: number;
}

const NOTE = { C5: 523.25, E5: 659.25, G5: 783.99, C6: 1046.5, E6: 1318.51, G6: 1567.98, G3: 196, C7: 2093 };
const seq = (freqs: number[], step: number, wave: OscillatorType, gain = 1): Tone[] =>
  freqs.map((freq, i) => ({ freq, at: i * step, dur: step, wave, gain }));

/** Bảng âm theo docs/06 mục 5 — xuất ra để test được */
export const SOUNDS: Record<SoundName, Tone[]> = {
  // "ting" trong trẻo: C6 → E6, mỗi nốt 80 ms
  correct: seq([NOTE.C6, NOTE.E6], 0.08, 'sine'),
  // "ting-ting-ting": C6 → E6 → G6
  easy: seq([NOTE.C6, NOTE.E6, NOTE.G6], 0.08, 'sine'),
  // "bụp" mềm, không chói: triangle 196 Hz, 120 ms, nhỏ dần
  wrong: [{ freq: NOTE.G3, at: 0, dur: 0.12, wave: 'triangle', gain: 0.9 }],
  // hợp âm rải C5-E5-G5-C6, mỗi nốt 90 ms
  levelUp: seq([NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6], 0.09, 'sine'),
  // fanfare ngắn C5-G5-C6 (confetti do giao diện lo)
  sessionDone: [
    ...seq([NOTE.C5, NOTE.G5], 0.1, 'triangle', 0.8),
    { freq: NOTE.C6, at: 0.2, dur: 0.35, wave: 'triangle', gain: 0.8 },
  ],
  // chuông lấp lánh: sine 1568 + 2093 Hz cùng lúc, vang nhẹ
  mastered: [
    { freq: NOTE.G6, at: 0, dur: 0.6, wave: 'sine', gain: 0.6 },
    { freq: NOTE.C7, at: 0, dur: 0.6, wave: 'sine', gain: 0.4 },
  ],
};

/** Khi giọng đọc đang phát thì hạ âm hiệu ứng còn chừng này (giọng luôn ưu tiên) */
export const DUCK_FACTOR = 0.3;

export function createSounds(makeContext: () => AudioContext) {
  let ctx: AudioContext | null = null;
  let enabled = true;
  let volume = 0.4;
  let ducked = false;

  function play(name: SoundName): void {
    if (!enabled || volume <= 0) return;
    // Tạo AudioContext lần đầu khi cần: trình duyệt chỉ cho phát sau thao tác của người dùng
    ctx ??= makeContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime + 0.01;
    const level = volume * (ducked ? DUCK_FACTOR : 1);
    for (const tone of SOUNDS[name]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = tone.wave;
      osc.frequency.value = tone.freq;
      const start = t0 + tone.at;
      const end = start + tone.dur;
      // Envelope nhanh: lên trong 5 ms, tắt dần theo hàm mũ để không có tiếng "tách"
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, level * tone.gain), start + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(g).connect(ctx.destination);
      osc.start(start);
      osc.stop(end + 0.02);
    }
  }

  return {
    play,
    configure(opts: { enabled: boolean; volume: number }) {
      enabled = opts.enabled;
      volume = Math.min(1, Math.max(0, opts.volume));
    },
    setDucked(v: boolean) {
      ducked = v;
    },
  };
}

let shared: ReturnType<typeof createSounds> | null = null;
/** Một bộ âm dùng chung cho cả trang */
export function browserSounds() {
  shared ??= createSounds(() => new AudioContext());
  return shared;
}
