import { currentLang, type Lang, setLang } from '../lang';
import { vi } from '../strings.vi';
import { ThemePicker } from './ThemePicker';

/** Nút gạt VI/EN. Đổi xong thì tải lại trang để mọi chuỗi đã đọc lúc nạp module ăn ngôn ngữ mới */
export function LangSwitch({ compact = false }: { compact?: boolean }) {
  const lang = currentLang();
  const opts: [Lang, string][] = compact
    ? [
        ['vi', 'VI'],
        ['en', 'EN'],
      ]
    : [
        ['vi', vi.language.vi],
        ['en', vi.language.en],
      ];
  return (
    <fieldset className="inline-flex rounded-full border-0 bg-white/80 p-0.5 shadow-sm" aria-label={vi.language.title}>
      {opts.map(([l, label]) => (
        <button
          key={l}
          type="button"
          data-testid={`lang-${l}`}
          aria-pressed={lang === l}
          onClick={() => lang !== l && setLang(l)}
          className={`rounded-full px-3 py-1 text-sm font-semibold transition-colors ${
            lang === l ? 'bg-grape text-white' : 'text-muted hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </fieldset>
  );
}

export function LanguageSection() {
  return (
    <section className="card flex flex-col gap-3" data-testid="language-section">
      <h2 className="text-lg font-semibold">{vi.language.title}</h2>
      <p className="text-sm text-muted">{vi.language.intro}</p>
      <div>
        <LangSwitch />
      </div>
    </section>
  );
}

export function ThemeSection() {
  return (
    <section className="card flex flex-col gap-3" data-testid="theme-section">
      <h2 className="text-lg font-semibold">{vi.theme.title}</h2>
      <ThemePicker />
    </section>
  );
}
