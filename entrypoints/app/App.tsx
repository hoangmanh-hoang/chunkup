import { type ReactNode, useEffect, useRef, useState } from 'react';
import { browser } from 'wxt/browser';
import { sessionService, statsService } from '../../src/data/sessionService';
import { isPwa } from '../../src/services/platform';
import { MASCOT_NAMES, MASCOTS, Mascot } from '../../src/ui/components/Mascot';
import { useCountUp } from '../../src/ui/hooks/useCountUp';
import { useHashRoute } from '../../src/ui/hooks/useHashRoute';
import { vi } from '../../src/ui/strings.vi';
import { useMascot } from '../../src/ui/useMascot';
import { BackupBanner } from './BackupBanner';
import { ChunkDetail } from './pages/ChunkDetail';
import { DraftReview } from './pages/DraftReview';
import { LabData } from './pages/LabData';
import { LabScheduler } from './pages/LabScheduler';
import { LabShadow } from './pages/LabShadow';
import { LabTuning } from './pages/LabTuning';
import { LabVoice } from './pages/LabVoice';
import { Library } from './pages/Library';
import { Notebook, NotebookAdd } from './pages/Notebook';
import { Review } from './pages/Review';
import { SettingsData } from './pages/SettingsData';
import { SettingsVoice } from './pages/SettingsVoice';
import { GoalRing, Stats } from './pages/Stats';

// Trang app đầy đủ (mở trong tab). GĐ 1: trang chào + xem trước 17 cụm mẫu.
// GĐ 2 trở đi: dữ liệu thật từ IndexedDB, router (Hôm nay · Thư viện · Sổ tay · Ôn tập · Thống kê · Cài đặt · Lab).

function StatCard({ icon, label, value, tone }: { icon: string; label: string; value: number; tone: string }) {
  return (
    <div className="card flex flex-col gap-1">
      <span className="text-sm text-muted">
        {icon} {label}
      </span>
      <span className={`text-4xl font-bold tabular-nums ${tone}`}>{useCountUp(value)}</span>
    </div>
  );
}

export function App() {
  const route = useHashRoute();
  // key = route: mỗi lần đổi trang, khối bọc được tạo mới nên hiệu ứng trồi lên chạy lại
  return (
    <div key={route} className="page-enter">
      {pageFor(route)}
    </div>
  );
}

function pageFor(route: string): ReactNode {
  if (route === '/lab/data') return <LabData />;
  if (route === '/lab/scheduler') return <LabScheduler />;
  if (route === '/settings/voice') return <SettingsVoice />;
  if (route === '/settings/data') return <SettingsData />;
  if (route === '/review') return <Review />;
  if (route === '/lab/voice') return <LabVoice />;
  if (route === '/lab/shadow') return <LabShadow />;
  if (route === '/lab/fsrs') return <LabTuning />;
  if (route === '/stats') return <Stats />;
  if (route === '/library') return <Library />;
  if (route === '/notebook') return <Notebook />;
  if (route === '/notebook/add') return <NotebookAdd />;
  if (route === '/review-data') return <DraftReview />;
  if (route.startsWith('/chunk/')) return <ChunkDetail id={decodeURIComponent(route.slice('/chunk/'.length))} />;
  return <Home />;
}

function Home() {
  const now = new Date();
  const [stats, setStats] = useState<{ due: number; fresh: number; mastered: number; minutes: number } | null>(null);
  const [day, setDay] = useState<Awaited<ReturnType<typeof statsService.today>> | null>(null);
  useEffect(() => {
    sessionService.today(new Date()).then(setStats, () => setStats(null));
    statsService.today(new Date()).then(setDay, () => setDay(null));
    // Huy hiệu số thẻ đến hạn cập nhật ngay khi mở app (không đợi báo thức 30 phút)
    browser.runtime.sendMessage({ type: 'RESCHEDULE' }).catch(() => {});
  }, []);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-8">
      <header className="relative z-30 flex flex-wrap items-center gap-4">
        <MascotPicker />
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{vi.appName}</h1>
          <p className="text-muted">{vi.tagline}</p>
        </div>
        <a href="#/stats" className="flex items-center gap-2" data-testid="home-streak" title={vi.statsPage.nav}>
          <GoalRing value={day?.goal ?? 0} size={44} />
          <span className="chip !bg-amber-50 !text-sun">{vi.statsPage.streak(day?.streak.days ?? 0)}</span>
          <span className="chip !bg-violet-50 !text-grape">{vi.statsPage.xp(day?.xp ?? 0)}</span>
        </a>
      </header>

      <BackupBanner />

      <Greeting text={vi.greeting(now.getHours())} />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon="⏰" label={vi.stats.due} value={stats?.due ?? 0} tone="text-sun" />
        <StatCard icon="🌱" label={vi.stats.newToday} value={stats?.fresh ?? 0} tone="text-primary" />
        <StatCard icon="🌟" label={vi.stats.mastered} value={stats?.mastered ?? 0} tone="text-grape" />
      </section>

      <div className="flex flex-col items-center gap-2">
        <a className="btn btn-primary btn-breathe px-10 py-4 text-lg" href="#/review" data-testid="start">
          ▶ {vi.startLearning}
          {stats && stats.due + stats.fresh > 0 && (
            <span className="font-normal opacity-90">(≈ {stats.minutes} phút)</span>
          )}
        </a>
      </div>

      <a href="#/notebook" className="card flex items-center gap-4 !p-5 hover:shadow-glow" data-testid="open-notebook">
        <span className="text-3xl">📒</span>
        <div className="flex-1">
          <h2 className="text-lg font-semibold">{vi.notebook.title}</h2>
          <p className="text-sm text-muted">{vi.notebook.intro}</p>
        </div>
        <span className="text-muted">→</span>
      </a>

      <a href="#/stats" className="card flex items-center gap-4 !p-5 hover:shadow-glow" data-testid="open-stats">
        <span className="text-3xl">📊</span>
        <div className="flex-1">
          <h2 className="text-lg font-semibold">{vi.statsPage.title}</h2>
          <p className="text-sm text-muted">
            {vi.statsPage.levelsTitle} · {vi.statsPage.heatTitle} · {vi.statsPage.storageTitle}
          </p>
        </div>
        <span className="text-muted">→</span>
      </a>

      <a href="#/library" className="card flex items-center gap-4 !p-5 hover:shadow-glow" data-testid="open-library">
        <span className="text-3xl">📚</span>
        <div className="flex-1">
          <h2 className="text-lg font-semibold">{vi.library.title}</h2>
          <p className="text-sm text-muted">{vi.library.search}</p>
        </div>
        <span className="text-muted">→</span>
      </a>

      <footer className="pb-4 text-center text-xs text-muted" data-testid="footer">
        <a href="#/lab/data" className="underline hover:text-ink">
          🧪 {vi.openLabData}
        </a>{' '}
        ·{' '}
        <a href="#/lab/scheduler" className="underline hover:text-ink">
          📈 {vi.openLabScheduler}
        </a>{' '}
        ·{' '}
        <a href="#/settings/voice" className="underline hover:text-ink">
          🔊 {vi.openSettingsVoice}
        </a>{' '}
        ·{' '}
        <a href="#/settings/data" className="underline hover:text-ink" data-testid="open-settings-data">
          💾 {vi.openSettingsData}
        </a>{' '}
        ·{' '}
        <a href="#/lab/voice" className="underline hover:text-ink">
          🎧 {vi.openLabVoice}
        </a>{' '}
        ·{' '}
        {!isPwa() && (
          <>
            <a href={browser.runtime.getURL('/pdf.html')} className="underline hover:text-ink" data-testid="open-pdf">
              {vi.pdf.open}
            </a>{' '}
            ·{' '}
          </>
        )}
        <a href="#/lab/shadow" className="underline hover:text-ink">
          🎙 {vi.shadow.labTitle}
        </a>{' '}
        ·{' '}
        <a href="#/lab/fsrs" className="underline hover:text-ink">
          {vi.tuning.link}
        </a>{' '}
        · v{browser.runtime.getManifest().version}
        {!isPwa() && ` · ID ${browser.runtime.id}`}
      </footer>
    </div>
  );
}

function Greeting({ text }: { text: string }) {
  const [kind] = useMascot();
  return (
    <h2 className="flex items-center gap-2 text-xl font-semibold">
      <span className="mascot-wave">
        <Mascot kind={kind} size={30} />
      </span>
      {text}
    </h2>
  );
}

/** Bấm vào linh vật ở góc trên để đổi con khác */
function MascotPicker() {
  const [kind, choose] = useMascot();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        className="mascot-bob block rounded-[22%] transition-transform hover:scale-110"
        title={vi.mascot.change}
        data-testid="mascot"
        onClick={() => setOpen((o) => !o)}
      >
        <Mascot kind={kind} size={60} />
      </button>
      {open && (
        <div className="card pop-in absolute top-16 left-0 z-20 w-72 !p-4" data-testid="mascot-menu">
          <p className="mb-3 text-sm font-semibold">{vi.mascot.title}</p>
          <div className="grid grid-cols-3 gap-3">
            {MASCOTS.map((k) => (
              <button
                key={k}
                type="button"
                className={`flex flex-col items-center gap-1 rounded-2xl p-2 text-xs transition hover:-translate-y-1 hover:bg-emerald-50 ${
                  k === kind ? 'bg-emerald-50 ring-2 ring-primary' : ''
                }`}
                onClick={() => {
                  choose(k);
                  setOpen(false);
                }}
              >
                <Mascot kind={k} size={52} />
                {MASCOT_NAMES[k]}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
