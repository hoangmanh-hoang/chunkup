// Ghi âm (MediaRecorder) + nhận dạng (webkitSpeechRecognition) chạy song song cho nhại theo (docs/06 mục 6).
// Chỉ chạy được ở trang của extension (side panel, app) sau khi đã cấp quyền micro ở trang mic-setup.

interface RecResultEvent {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

export interface Recording {
  blob: Blob | null;
  transcript: string;
  /** Lỗi nhận dạng (mất mạng, không nghe thấy…) — vẫn có bản ghi để nghe lại */
  error?: string;
}

export interface RecordingSession {
  stop(): Promise<Recording>;
}

const RecognitionCtor = () =>
  (
    globalThis as unknown as {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    }
  ).SpeechRecognition ??
  (globalThis as unknown as { webkitSpeechRecognition?: new () => Recognition }).webkitSpeechRecognition;

export const canRecognize = () => !!RecognitionCtor();

export class MicError extends Error {
  constructor(public kind: 'denied' | 'none') {
    super(kind === 'denied' ? 'Micro bị chặn' : 'Không mở được micro');
  }
}

export async function startRecording(onInterim: (text: string) => void): Promise<RecordingSession> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    throw new MicError(e instanceof DOMException && e.name === 'NotAllowedError' ? 'denied' : 'none');
  }
  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(stream);
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  const recorded = new Promise<Blob | null>((resolve) => {
    recorder.onstop = () =>
      resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }) : null);
  });
  recorder.start();

  let finalText = '';
  let interim = '';
  let error: string | undefined;
  const Ctor = RecognitionCtor();
  const rec = Ctor ? new Ctor() : null;
  const recEnded = new Promise<void>((resolve) => {
    if (!rec) {
      error = 'Trình duyệt không có nhận dạng giọng nói';
      resolve();
      return;
    }
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (!r) continue;
        if (r.isFinal) finalText += `${r[0].transcript} `;
        else interim += r[0].transcript;
      }
      onInterim((finalText + interim).trim());
    };
    rec.onerror = (e) => {
      if (e.error !== 'aborted')
        error = e.error === 'no-speech' ? 'Không nghe thấy tiếng' : `Nhận dạng lỗi: ${e.error}`;
    };
    rec.onend = () => resolve();
    rec.start();
  });

  return {
    async stop() {
      rec?.stop();
      if (recorder.state !== 'inactive') recorder.stop();
      // Nhận dạng trực tuyến có thể trả kết quả cuối chậm vài trăm ms; quá 4 giây thì thôi
      await Promise.race([recEnded, new Promise((r) => setTimeout(r, 4000))]);
      const blob = await recorded;
      for (const t of stream.getTracks()) t.stop();
      const transcript = (finalText + interim).trim();
      return { blob, transcript, ...(error && !transcript ? { error } : {}) };
    },
  };
}

/** Đỉnh âm lượng theo `bins` khoảng để vẽ dạng sóng */
export async function peaksOf(blob: Blob, bins = 120): Promise<number[]> {
  const ctx = new AudioContext();
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    const data = buf.getChannelData(0);
    const size = Math.max(1, Math.floor(data.length / bins));
    const out: number[] = [];
    for (let b = 0; b < bins; b++) {
      let peak = 0;
      for (let i = b * size; i < Math.min(data.length, (b + 1) * size); i++)
        peak = Math.max(peak, Math.abs(data[i] ?? 0));
      out.push(peak);
    }
    return out;
  } finally {
    void ctx.close();
  }
}
