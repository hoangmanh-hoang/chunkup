import { describe, expect, it } from 'vitest';
import { isLikelyMale, pickVoice, rankVoices } from '../../src/core/text/voices';
import { createTts, VOICE_MODES, withChunkCommas } from '../../src/services/tts';

const V = (name: string, lang = 'en-US') => ({ name, lang }) as SpeechSynthesisVoice;
const EDGE = [
  V('Microsoft Zira - English (United States)'),
  V('Microsoft Aria Online (Natural) - English (United States)'),
  V('Microsoft Andrew Online (Natural) - English (United States)'),
  V('Microsoft HoaiMy Online (Natural) - Vietnamese (Vietnam)', 'vi-VN'),
  V('Microsoft David - English (United States)'),
];

describe('Xếp hạng & chọn giọng (cùng luật voice-lab)', () => {
  it('Natural trước, tiếng Anh, giọng nam, rồi theo tên', () => {
    expect(rankVoices(EDGE).map((v) => v.name.split(' ')[1])).toEqual(['Andrew', 'Aria', 'HoaiMy', 'David', 'Zira']);
  });
  it('chưa chọn → giọng Natural tiếng Anh có vẻ nam', () => {
    expect(pickVoice(EDGE, '')?.name).toContain('Andrew');
  });
  it('đã chọn và máy còn có → dùng đúng giọng đó; máy không còn → tự chọn lại', () => {
    expect(pickVoice(EDGE, EDGE[1]?.name ?? '')?.name).toContain('Aria');
    expect(pickVoice(EDGE, 'Microsoft Brian Online (Natural)')?.name).toContain('Andrew');
  });
  it('Chrome không có Natural → giọng tiếng Anh đầu tiên; không có tiếng Anh → null', () => {
    expect(pickVoice([V('Google UK English Male', 'en-GB'), V('Google Deutsch', 'de-DE')], '')?.name).toBe(
      'Google UK English Male',
    );
    expect(pickVoice([V('Google Deutsch', 'de-DE')], '')).toBeNull();
    expect(isLikelyMale(V('Google UK English Male'))).toBe(true);
  });
});

/** Web Speech giả: ghi lại từng lượt đọc, kết thúc ngay (hoặc không bao giờ, để thử lưới an toàn) */
function fakeEnv(opts: { voices?: SpeechSynthesisVoice[]; neverEnd?: boolean; lateVoices?: boolean } = {}) {
  const log: string[] = [];
  let list = opts.lateVoices ? [] : (opts.voices ?? EDGE);
  const listeners = new Set<() => void>();
  const synth = {
    getVoices: () => list,
    speak(u: SpeechSynthesisUtterance) {
      log.push(`say "${u.text}" rate=${u.rate} pitch=${u.pitch} voice=${u.voice?.name.split(' ')[1] ?? '-'}`);
      if (!opts.neverEnd) queueMicrotask(() => u.onend?.({} as SpeechSynthesisEvent));
    },
    cancel: () => log.push('cancel'),
    addEventListener: (_: 'voiceschanged', cb: () => void) => listeners.add(cb),
    removeEventListener: (_: 'voiceschanged', cb: () => void) => listeners.delete(cb),
  };
  const tts = createTts({
    synth,
    makeUtterance: (text) => ({ text }) as SpeechSynthesisUtterance,
    sleep: async (ms, signal) => {
      // Hết hạn chờ danh sách giọng (2000ms): trong bài thử nạp chậm thì để sự kiện voiceschanged tới trước
      if (ms === 2000 && opts.lateVoices) return new Promise(() => {});
      if (!signal?.aborted && ms < 3000) log.push(`nghỉ ${ms}ms`);
      // lưới an toàn (≥ 3000ms) chỉ chạy thật trong bài thử neverEnd
      if (ms >= 3000 && !opts.neverEnd) await new Promise(() => {});
    },
  });
  const fireVoices = () => {
    list = EDGE;
    for (const cb of listeners) cb();
  };
  return { log, tts, fireVoices };
}

describe('Đọc theo 2 chế độ (docs/06 mục 1)', () => {
  const sentence = 'The manager | allows staff | to listen to music.';
  it('Đọc chậm: cả câu MỘT lượt, rate 0.85, dấu phẩy ở ranh giới cụm', async () => {
    const { log, tts } = fakeEnv();
    await tts.speak(sentence, { name: '', mode: 'slow' });
    expect(log).toEqual([
      'cancel',
      'say "The manager, allows staff, to listen to music." rate=0.85 pitch=1 voice=Andrew',
    ]);
  });
  it('dấu phẩy: không thêm khi cụm đã có dấu câu, không thêm sau cụm cuối', () => {
    expect(withChunkCommas(['If it rains,', 'we stay', 'home.'])).toBe('If it rains, we stay, home.');
    expect(withChunkCommas(['Hello there.'])).toBe('Hello there.');
    expect(withChunkCommas([])).toBe('');
  });
  it('Nối âm bản xứ: cả câu một lượt, rate 1.0, bỏ dấu |', async () => {
    const { log, tts } = fakeEnv();
    await tts.speak(sentence, { name: '', mode: 'linked' });
    expect(log).toEqual(['cancel', 'say "The manager allows staff to listen to music." rate=1 pitch=1 voice=Andrew']);
  });
  it('câu không chia cụm thì đọc một lượt kể cả chế độ chậm', async () => {
    const { log, tts } = fakeEnv();
    await tts.speak('Hello there.', { name: '', mode: 'slow' });
    expect(log.filter((l) => l.startsWith('say'))).toEqual(['say "Hello there." rate=0.85 pitch=1 voice=Andrew']);
  });
  it('dùng giọng đã chọn trong Cài đặt', async () => {
    const { log, tts } = fakeEnv();
    await tts.speak('Hi | there.', { name: EDGE[1]?.name ?? '', mode: 'linked' });
    expect(log.at(-1)).toContain('voice=Aria');
  });
  it('dừng trước khi kịp đọc (AbortSignal): không phát gì', async () => {
    const { log, tts } = fakeEnv();
    const ac = new AbortController();
    ac.abort();
    await tts.speak(sentence, { name: '', mode: 'slow' }, ac.signal);
    expect(log.filter((l) => l.startsWith('say'))).toEqual([]);
  });
  it('Edge nạp giọng chậm: chờ voiceschanged rồi mới chọn giọng', async () => {
    const { log, tts, fireVoices } = fakeEnv({ lateVoices: true });
    const p = tts.speak('Hi.', { name: '', mode: 'linked' });
    await Promise.resolve();
    fireVoices();
    await p;
    expect(log.at(-1)).toContain('voice=Andrew');
  });
  it('onend không bao giờ tới: lưới an toàn vẫn kết thúc, câu sau đọc được', async () => {
    const { log, tts } = fakeEnv({ neverEnd: true });
    await tts.speak('One | two.', { name: '', mode: 'slow' });
    await tts.speak('Three.', { name: '', mode: 'linked' });
    expect(log.filter((l) => l.startsWith('say'))).toHaveLength(2);
  });
  it('hằng số đúng như đã chốt', () => {
    expect(VOICE_MODES).toEqual({ slow: { rate: 0.85, joinChunks: true }, linked: { rate: 1, joinChunks: false } });
  });
});
