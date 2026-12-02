import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import { sessionService } from '../../src/data/sessionService';
import { Owl } from '../../src/ui/components/Owl';
import { vi } from '../../src/ui/strings.vi';

type BgStatus = { state: 'checking' } | { state: 'ok'; version: string } | { state: 'fail' };

// Popup khi bấm icon extension: xem nhanh + mở app / side panel.
export function App() {
  const [bg, setBg] = useState<BgStatus>({ state: 'checking' });
  const [due, setDue] = useState<number | null>(null);

  useEffect(() => {
    // Trang extension đọc thẳng IndexedDB (cùng origin với background) — không cần nhắn tin
    sessionService.today(new Date()).then(
      (s) => setDue(s.due),
      () => setDue(null),
    );
  }, []);

  useEffect(() => {
    // Tự kiểm tra: PING tới background, nhận PONG → popup và nền "nói chuyện" được với nhau
    browser.runtime
      .sendMessage({ type: 'PING' })
      .then((res: unknown) => {
        const r = res as { type?: string; version?: string } | undefined;
        setBg(r?.type === 'PONG' ? { state: 'ok', version: r.version ?? '?' } : { state: 'fail' });
      })
      .catch(() => setBg({ state: 'fail' }));
  }, []);

  const openApp = async () => {
    await browser.tabs.create({ url: browser.runtime.getURL('/app.html') });
    window.close();
  };

  const openSidePanel = async () => {
    // sidePanel.open phải gọi ngay trong thao tác bấm của người dùng (user gesture)
    const win = await browser.windows.getCurrent();
    if (win.id !== undefined) await browser.sidePanel.open({ windowId: win.id });
    window.close();
  };

  return (
    <main className="flex flex-col gap-4 bg-cream p-5">
      <header className="flex items-center gap-3">
        <Owl size={44} />
        <div>
          <h1 className="text-lg font-bold leading-tight">{vi.appName}</h1>
          <p className="text-sm text-muted">{vi.tagline}</p>
        </div>
      </header>

      <div className="card flex items-center justify-between !p-4">
        <span className="text-sm text-muted">⏰ {vi.dueToday}</span>
        <span className="text-2xl font-bold text-sun" data-testid="popup-due">
          {due ?? '–'}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <button type="button" className="btn btn-primary" onClick={openApp}>
          {vi.openApp}
        </button>
        <button type="button" className="btn btn-ghost" onClick={openSidePanel}>
          {vi.openSidePanel}
        </button>
      </div>

      <p className="text-center text-xs text-muted" data-testid="bg-status">
        {bg.state === 'checking' && vi.bgChecking}
        {bg.state === 'ok' && vi.bgConnected(bg.version)}
        {bg.state === 'fail' && <span className="text-coral">{vi.bgFailed}</span>}
      </p>
    </main>
  );
}
