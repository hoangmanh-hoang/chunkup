import { useRef, useState } from 'react';
import { Owl } from '../../src/ui/components/Owl';

// Trang xin quyền micro một lần (popup/side panel thường không hiện được hộp thoại xin quyền).
// Sau khi cấp ở đây, side panel dùng lại quyền của extension để ghi âm khi nhại theo (GĐ 9).
type MicState = 'idle' | 'asking' | 'granted' | 'denied' | 'error';

export function App() {
  const [state, setState] = useState<MicState>('idle');
  const [level, setLevel] = useState(0);
  const running = useRef(false);

  const ask = async () => {
    if (running.current) return;
    running.current = true;
    setState('asking');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setState('granted');
      // Hiện thanh mức âm 6 giây để chắc chắn micro thu được tiếng thật
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      const start = performance.now();
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (const v of data) peak = Math.max(peak, Math.abs(v - 128));
        setLevel(Math.min(1, (peak / 128) * 1.6));
        if (performance.now() - start < 6000) {
          requestAnimationFrame(tick);
        } else {
          for (const track of stream.getTracks()) track.stop();
          void ctx.close();
          setLevel(0);
          running.current = false;
        }
      };
      tick();
    } catch (err) {
      running.current = false;
      setState(err instanceof DOMException && err.name === 'NotAllowedError' ? 'denied' : 'error');
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-5 p-6 text-center">
      <Owl size={72} />
      <h1 className="text-2xl font-bold">Cấp quyền micro cho ChunkUp</h1>
      <p className="text-muted">
        Micro dùng để <b>nhại theo</b>: app ghi âm câu bạn nói và so với giọng mẫu. Âm thanh chỉ xử lý trên máy bạn.
      </p>

      <button type="button" className="btn btn-primary px-8 py-4 text-lg" onClick={ask} disabled={state === 'asking'}>
        🎙 {state === 'granted' ? 'Thử lại micro' : 'Cấp quyền micro'}
      </button>

      {state === 'granted' && (
        <div className="card w-full">
          <p className="mb-3 font-semibold text-primary">✓ Đã cấp quyền. Nói thử vài từ để xem thanh mức âm:</p>
          <div className="h-4 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-75"
              style={{ width: `${level * 100}%` }}
            />
          </div>
          <p className="mt-3 text-sm text-muted">Xong rồi thì có thể đóng tab này.</p>
        </div>
      )}
      {state === 'denied' && (
        <p className="text-coral">
          Micro đang bị chặn. Bấm biểu tượng 🔒 trên thanh địa chỉ → cho phép Micro → tải lại trang.
        </p>
      )}
      {state === 'error' && (
        <p className="text-coral">Không mở được micro (máy chưa có micro hoặc đang bị app khác dùng).</p>
      )}
    </main>
  );
}
