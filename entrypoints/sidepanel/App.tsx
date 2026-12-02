import { browser } from 'wxt/browser';
import { Mascot } from '../../src/ui/components/Mascot';
import { QuickLookup } from '../../src/ui/lookup/QuickLookup';
import { vi } from '../../src/ui/strings.vi';
import { useMascot } from '../../src/ui/useMascot';
import { ShadowSection } from './ShadowSection';

// Side panel: nơi ôn nhanh (GĐ 4), nhại theo (GĐ 9) và tra nhanh (GĐ 8).
export function App() {
  const [mascot] = useMascot();
  const openApp = () => browser.tabs.create({ url: browser.runtime.getURL('/app.html') });

  return (
    <main className="flex min-h-screen flex-col gap-4 p-4">
      <header className="flex items-center gap-3">
        <Mascot kind={mascot} size={36} className="mascot-bob" />
        <div>
          <h1 className="font-bold leading-tight">{vi.appName}</h1>
          <p className="text-xs text-muted">{vi.tagline}</p>
        </div>
      </header>

      <section className="card">
        <h2 className="mb-1 font-semibold">⚡ Ôn nhanh</h2>
        <p className="text-sm text-muted">Phiên ôn 5–10 phút ngay cạnh trang đang đọc. {vi.comingIn('GĐ 4')}.</p>
      </section>

      <QuickLookup />

      <ShadowSection />

      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => browser.tabs.create({ url: browser.runtime.getURL('/pdf.html') })}
        data-testid="open-pdf"
      >
        {vi.pdf.open}
      </button>

      <button type="button" className="btn btn-ghost mt-auto" onClick={openApp}>
        {vi.openApp} ↗
      </button>
    </main>
  );
}
