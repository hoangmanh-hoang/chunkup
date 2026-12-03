import { lazy, type ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { browser } from 'wxt/browser';
import { sessionService, statsService } from '../../src/data/sessionService';
import { isPwa } from '../../src/services/platform';
import { LangSwitch } from '../../src/ui/components/LangSwitch';
import { MASCOT_NAMES, MASCOTS, Mascot } from '../../src/ui/components/Mascot';
import { ThemeDialog } from '../../src/ui/components/ThemePicker';
import { useCountUp } from '../../src/ui/hooks/useCountUp';
import { useHashRoute } from '../../src/ui/hooks/useHashRoute';
import { vi } from '../../src/ui/strings.vi';
import { useMascot } from '../../src/ui/useMascot';
import { BackupBanner } from './BackupBanner';
import { ChunkDetail } from './pages/ChunkDetail';
import { Library } from './pages/Library';
import { LookupPage } from './pages/LookupPage';
import { Notebook, NotebookAdd } from './pages/Notebook';
import { Review } from './pages/Review';
import { SettingsData } from './pages/SettingsData';
import { GoalRing, Stats } from './pages/Stats';

// Trang ít mở (lab, công cụ duyệt, giọng đọc) tách thành file riêng: app mở nhanh hơn, nhất là trên điện thoại
const DraftReview = lazy(() => import('./pages/DraftReview').then((m) => ({ default: m.DraftReview })));
const LabData = lazy(() => import('./pages/LabData').then((m) => ({ default: m.LabData })));
const LabScheduler = lazy(() => import('./pages/LabScheduler').then((m) => ({ default: m.LabScheduler })));
const LabShadow = lazy(() => import('./pages/LabShadow').then((m) => ({ default: m.LabShadow })));
const LabTuning = lazy(() => import('./pages/LabTuning').then((m) => ({ default: m.LabTuning })));
const LabVoice = lazy(() => import('./pages/LabVoice').then((m) => ({ default: m.LabVoice })));
const SettingsVoice = lazy(() => import('./pages/SettingsVoice').then((m) => ({ default: m.SettingsVoice })));

// Trang app đầy đủ (mở trong tab). GĐ 1: trang chào + xem trước 17 cụm mẫu.
// GĐ 2 trở đi: dữ liệu thật từ IndexedDB, router (Hôm nay · Thư viện · Sổ tay · Ôn tập · Thống kê · Cài đặt · Lab).

function StatCard({ icon, label, value, tone }: { icon: string; label: string; value: number; tone: string }) {
  return (
    <div className="card flex items-center gap-4 !p-5">
      <span className="grid size-12 place-items-center rounded-2xl bg-gray-50 text-2xl">{icon}</span>
      <div className="flex flex-col">
        <span className="text-sm text-muted">{label}</span>
        <span className={`text-3xl font-bold tabular-nums ${tone}`}>{useCountUp(value)}</span>
      </div>
    </div>
  );
}

function Tile(p: { href: string; testId: string; icon: string; tint: string; title: string; desc: string }) {
  return (
    <a href={p.href} className="card tile group flex flex-col gap-3 !p-5" data-testid={p.testId}>
      <span
        className={`grid size-12 place-items-center rounded-2xl text-2xl transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6 ${p.tint}`}
      >
        {p.icon}
      </span>
      <div>
        <h2 className="font-semibold">{p.title}</h2>
        <p className="text-sm text-muted">{p.desc}</p>
      </div>
      <span className="text-sm font-medium text-primary transition-transform duration-300 group-hover:translate-x-1">
        {vi.home.open} →
      </span>
    </a>
  );
}

export function App() {
  const route = useHashRoute();
  // key = route: mỗi lần đổi trang, khối bọc được tạo mới nên hiệu ứng trồi lên chạy lại
  return (
    <div key={route} className="page-enter">
      <Suspense fallback={<p className="p-8 text-center text-muted">…</p>}>{pageFor(route)}</Suspense>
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
  if (route === '/lookup') return <LookupPage />;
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

  const [themeOpen, setThemeOpen] = useState(false);
  const h = vi.home;
  const todo = (stats?.due ?? 0) + (stats?.fresh ?? 0);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 px-5 py-7">
      <header className="relative z-30 flex flex-wrap items-center gap-4">
        <MascotPicker />
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">{vi.appName}</h1>
          <p className="text-muted">{vi.tagline}</p>
        </div>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-lg shadow-sm transition-transform hover:scale-110"
          title={vi.theme.button}
          aria-label={vi.theme.button}
          onClick={() => setThemeOpen(true)}
          data-testid="open-theme"
        >
          🎨
        </button>
        <LangSwitch compact />
        <a href="#/stats" className="flex items-center gap-2" data-testid="home-streak" title={vi.statsPage.nav}>
          <span className="chip !bg-amber-50 !text-sun">{vi.statsPage.streak(day?.streak.days ?? 0)}</span>
          <span className="chip !bg-violet-50 !text-grape">{vi.statsPage.xp(day?.xp ?? 0)}</span>
        </a>
      </header>
      {themeOpen && <ThemeDialog onClose={() => setThemeOpen(false)} />}

      <BackupBanner />

      {/* Hàng 1: khung "Hôm nay" (2/3) + chuỗi ngày (1/3) */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="card hero-card relative overflow-hidden md:col-span-2 !p-7">
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex flex-1 flex-col gap-3">
              <Greeting text={vi.greeting(now.getHours())} />
              <p className="text-muted" data-testid="home-plan">
                {stats === null ? h.loading : todo > 0 ? h.plan(stats.due, stats.fresh, stats.minutes) : h.allDone}
              </p>
              <div>
                <a className="btn btn-primary btn-breathe px-8 py-4 text-lg" href="#/review" data-testid="start">
                  ▶ {vi.startLearning}
                </a>
              </div>
            </div>
            <a href="#/stats" className="flex flex-col items-center gap-1 self-center" title={h.goal}>
              <GoalRing value={day?.goal ?? 0} size={112} />
              <span className="text-xs text-muted">{h.doneToday(day?.doneToday ?? 0)}</span>
            </a>
          </div>
        </div>

        <a href="#/stats" className="card flex flex-col justify-between gap-3 !p-6" data-testid="home-streak-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted">{h.streakTitle}</span>
            <span className="flame text-3xl">🔥</span>
          </div>
          <div>
            <span className="text-5xl font-bold tabular-nums text-sun">{useCountUp(day?.streak.days ?? 0)}</span>
            <span className="ml-2 text-muted">{h.days}</span>
          </div>
          <div className="flex items-center justify-between rounded-2xl bg-violet-50 px-3 py-2 text-sm">
            <span className="text-muted">{h.xpToday}</span>
            <span className="font-semibold text-grape">+{day?.xpToday ?? 0} XP</span>
          </div>
        </a>
      </section>

      {/* Hàng 2: ba con số */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard icon="⏰" label={vi.stats.due} value={stats?.due ?? 0} tone="text-sun" />
        <StatCard icon="🌱" label={vi.stats.newToday} value={stats?.fresh ?? 0} tone="text-primary" />
        <StatCard icon="🌟" label={vi.stats.mastered} value={stats?.mastered ?? 0} tone="text-grape" />
      </section>

      {/* Hàng 3: lối tắt */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Tile
          href="#/notebook"
          testId="open-notebook"
          icon="📒"
          tint="bg-amber-100"
          title={vi.notebook.title}
          desc={h.notebookDesc}
        />
        <Tile
          href="#/library"
          testId="open-library"
          icon="📚"
          tint="bg-sky-100"
          title={vi.library.title}
          desc={h.libraryDesc}
        />
        <Tile
          href="#/stats"
          testId="open-stats"
          icon="📊"
          tint="bg-violet-100"
          title={vi.statsPage.title}
          desc={h.statsDesc}
        />
        <Tile
          href="#/lookup"
          testId="open-lookup"
          icon="🔎"
          tint="bg-emerald-100"
          title={vi.lookupPage.tile}
          desc={vi.lookupPage.tileDesc}
        />
      </section>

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
