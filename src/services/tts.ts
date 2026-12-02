// Giọng đọc bằng Web Speech API (docs/06). Chỉ chạy ở trang (app, side panel, content script):
// service worker MV3 không phát âm thanh được.
import { splitChunks } from '../core/text/chunks';
import { pickVoice } from '../core/text/voices';
import type { VoiceSettings } from '../core/types';

/** 2 chế độ đọc đã chốt (docs/06 mục 1). Hằng số, không có thanh chỉnh trên giao diện. */
export const VOICE_MODES = {
  /**
   * Đọc chậm kiểu file mẫu: cả câu MỘT lượt, dấu phẩy ở ranh giới cụm để giọng tự ngắt ngắn.
   * Không đọc riêng từng cụm: đo trong Edge (2026-12-02), giọng Online tự chèn khoảng lặng đầu/cuối
   * mỗi lượt + chờ mạng ~0,4 giây, nên 3 cụm đọc riêng mất ~7,4 giây so với 4,1 giây đọc một lượt —
   * chủ dự án nghe thấy "ngắt nghỉ quá lâu".
   */
  slow: { rate: 0.85, joinChunks: true },
  /** Nối âm bản xứ: cả câu một lượt, không chèn dấu phẩy, để giọng neural tự nối âm */
  linked: { rate: 1.0, joinChunks: false },
} as const;

/** "The manager | allows staff | to listen." → "The manager, allows staff, to listen." (không thêm dấu khi cụm đã có dấu câu) */
export function withChunkCommas(chunks: readonly string[]): string {
  return chunks.map((c, i) => (i < chunks.length - 1 && !/[,.;:!?]$/.test(c) ? `${c},` : c)).join(' ');
}
const PITCH = 1.0; // không hạ pitch giọng neural (dễ méo) — muốn trầm thì chọn giọng trầm

/** Phần nhỏ của Web Speech API mà ta dùng — tách ra để test bằng bản giả */
export interface SynthLike {
  getVoices(): SpeechSynthesisVoice[];
  speak(u: SpeechSynthesisUtterance): void;
  cancel(): void;
  addEventListener(type: 'voiceschanged', cb: () => void): void;
  removeEventListener(type: 'voiceschanged', cb: () => void): void;
}

export interface TtsDeps {
  synth: SynthLike;
  makeUtterance: (text: string) => SpeechSynthesisUtterance;
  sleep: (ms: number, signal?: AbortSignal) => Promise<void>;
}

const defaultSleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      resolve();
    });
  });

export function createTts(deps: TtsDeps) {
  const { synth } = deps;
  // Giữ tham chiếu utterance đang phát: có trình duyệt thu gom bộ nhớ rồi "quên" gọi onend
  const alive = new Set<SpeechSynthesisUtterance>();

  /** Edge nạp danh sách giọng chậm: chờ sự kiện voiceschanged tối đa `timeoutMs` */
  async function voices(timeoutMs = 2000): Promise<SpeechSynthesisVoice[]> {
    const now = synth.getVoices();
    if (now.length) return now;
    return new Promise((resolve) => {
      const done = () => {
        synth.removeEventListener('voiceschanged', done);
        resolve(synth.getVoices());
      };
      synth.addEventListener('voiceschanged', done);
      void deps.sleep(timeoutMs).then(done);
    });
  }

  function speakOnce(text: string, voice: SpeechSynthesisVoice | null, rate: number, signal?: AbortSignal) {
    return new Promise<void>((resolve) => {
      if (signal?.aborted || !text.trim()) return resolve();
      const u = deps.makeUtterance(text);
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      } else u.lang = 'en-US';
      u.rate = rate;
      u.pitch = PITCH;
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        alive.delete(u);
        resolve();
      };
      u.onend = finish;
      u.onerror = finish;
      // Lưới an toàn: onend có lúc không bao giờ tới → tự kết thúc sau thời gian ước lượng rộng tay
      void deps.sleep(3000 + (text.length * 120) / rate).then(finish);
      signal?.addEventListener('abort', () => {
        synth.cancel();
        finish();
      });
      alive.add(u);
      synth.speak(u);
    });
  }

  /**
   * Đọc một câu theo chế độ đã chọn. `chunked` là câu chia cụm bằng " | " (dữ liệu thư viện);
   * không có dấu | thì đọc cả câu một lượt dù ở chế độ chậm.
   */
  async function speak(chunked: string, settings: VoiceSettings, signal?: AbortSignal): Promise<void> {
    synth.cancel(); // câu mới thì ngắt câu đang đọc
    const voice = pickVoice(await voices(), settings.name);
    const mode = VOICE_MODES[settings.mode];
    const parts = splitChunks(chunked);
    const text = mode.joinChunks ? withChunkCommas(parts) : parts.join(' ');
    await speakOnce(text, voice, mode.rate, signal);
  }

  return { voices, speak, speakOnce, stop: () => synth.cancel() };
}

/** Bản dùng thật trên trang; gọi trong service worker sẽ báo lỗi rõ ràng */
export function browserTts() {
  if (typeof speechSynthesis === 'undefined') throw new Error('Trang này không có Web Speech API');
  return createTts({
    synth: speechSynthesis,
    makeUtterance: (text) => new SpeechSynthesisUtterance(text),
    sleep: defaultSleep,
  });
}
