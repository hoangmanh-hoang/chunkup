import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import { sessionService } from '../../src/data/sessionService';
import { Mascot } from '../../src/ui/components/Mascot';
import { useHashRoute } from '../../src/ui/hooks/useHashRoute';
import { QuickLookup } from '../../src/ui/lookup/QuickLookup';
import { vi } from '../../src/ui/strings.vi';
import { useMascot } from '../../src/ui/useMascot';
import { Review } from '../app/pages/Review';
import { ShadowSection } from './ShadowSection';

// Side panel: nơi ôn nhanh (GĐ 4), nhại theo (GĐ 9) và tra nhanh (GĐ 8).
export function App() {
  const [mascot] = useMascot();
  const openApp = () => browser.tabs.create({ url: browser.runtime.getURL('/app.html') });
  const route = useHashRoute();
  const [todo, setTodo] = useState<number | null>(null);
  useEffect(() => {
    if (route !== '/') return;
    sessionService.today(new Date()).then(
      (s) => setTodo(s.due + s.fresh),
      () => setTodo(null),
    );
  }, [route]);

  // Ôn ngay trong side panel: dùng lại đúng màn ôn của app; nút Thoát đặt hash về '#/' là quay lại đây
  if (route === '/review') return <Review />;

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
        <h2 className="mb-1 font-semibold">{vi.quickReview.title}</h2>
        <p className="text-sm text-muted">{vi.quickReview.intro}</p>
        <a href="#/review" className="btn btn-primary mt-3 w-full" data-testid="sp-review">
          ▶ {vi.startLearning}
          {todo !== null && todo > 0 && <span className="ml-2 rounded-full bg-white/25 px-2 text-sm">{todo}</span>}
        </a>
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
