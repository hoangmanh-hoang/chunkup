import { useCallback, useEffect, useMemo, useState } from 'react';
import { chunkMeaning } from '../../../src/core/lang';
import { countByStatus, filterLibrary, type LibraryItem, type LibraryQuery } from '../../../src/core/library/filter';
import { LEVEL_ICON } from '../../../src/core/session/summary';
import type { Level, Pack, Topic } from '../../../src/core/types';
import { settingsRepo } from '../../../src/data/repositories';
import { sessionService } from '../../../src/data/sessionService';
import { currentLang } from '../../../src/ui/lang';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.library;
const PACKS: Pack[] = ['A', 'B', 'C'];
const LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
const TOPICS: Topic[] = ['daily', 'office', 'academic', 'travel', 'general'];
const STATUSES = ['new', 'learning', 'known'] as const;

export function Select<T extends string>({
  label,
  value,
  options,
  names,
  onChange,
}: {
  label: string;
  value: T | undefined;
  options: readonly T[];
  names?: Record<string, string>;
  onChange: (v: T | undefined) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {label}
      <select
        className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink"
        value={value ?? ''}
        onChange={(e) => onChange((e.target.value || undefined) as T | undefined)}
      >
        <option value="">{t.all}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {names?.[o] ?? o}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Library() {
  const [items, setItems] = useState<LibraryItem[] | null>(null);
  const [q, setQ] = useState<LibraryQuery>({});
  const [error, setError] = useState('');
  const [preferred, setPreferred] = useState<Topic[]>([]);
  useEffect(() => {
    settingsRepo.get().then((s) => setPreferred(s.preferredTopics));
  }, []);
  async function togglePreferred(tp: Topic) {
    const next = preferred.includes(tp) ? preferred.filter((x) => x !== tp) : [...preferred, tp];
    setPreferred(next);
    await settingsRepo.update({ preferredTopics: next }, new Date());
  }

  const load = useCallback(() => {
    sessionService.libraryOverview().then(setItems, (e: unknown) => setError(String(e)));
  }, []);
  useEffect(load, [load]);

  const shown = useMemo(() => (items ? filterLibrary(items, q) : []), [items, q]);
  const counts = useMemo(() => countByStatus(items ?? []), [items]);

  async function toggleKnown(it: LibraryItem) {
    await sessionService.setKnown(it.chunk.id, it.status !== 'known');
    load();
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 px-6 py-8">
      <a href="#/" className="text-sm text-muted hover:text-ink">
        {vi.labData.back}
      </a>
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-bold">📚 {t.title}</h1>
        <a href="#/review-data" className="btn btn-ghost ml-auto !py-1.5 text-sm" data-testid="open-drafts">
          🧐 {vi.drafts.nav}
        </a>
        {items && (
          <span className="text-sm text-muted">
            {t.statusName.new} {counts.new} · {t.statusName.learning} {counts.learning} · {t.statusName.known}{' '}
            {counts.known}
          </span>
        )}
      </div>
      {error && <p className="text-coral">{vi.labData.error(error)}</p>}

      <section className="card flex flex-col gap-3">
        <input
          className="rounded-2xl border-2 border-line px-4 py-3 text-base focus:border-primary focus:outline-none"
          placeholder={t.search}
          value={q.text ?? ''}
          onChange={(e) => setQ({ ...q, text: e.target.value })}
          data-testid="lib-search"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Select
            label={t.pack}
            value={q.pack}
            options={PACKS}
            names={t.packName}
            onChange={(pack) => setQ({ ...q, pack })}
          />
          <Select label={t.level} value={q.level} options={LEVELS} onChange={(level) => setQ({ ...q, level })} />
          <Select
            label={t.topic}
            value={q.topic}
            options={TOPICS}
            names={vi.topic}
            onChange={(topic) => setQ({ ...q, topic })}
          />
          <Select
            label={t.status}
            value={q.status}
            options={STATUSES}
            names={t.statusName}
            onChange={(status) => setQ({ ...q, status })}
          />
        </div>
        <p className="text-xs text-muted">{t.knownHint}</p>
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3" data-testid="preferred">
          <span className="text-sm">{t.preferred}:</span>
          {TOPICS.map((tp) => (
            <button
              key={tp}
              type="button"
              aria-pressed={preferred.includes(tp)}
              className={`rounded-full px-3 py-1 text-sm ${preferred.includes(tp) ? 'bg-primary text-white' : 'bg-gray-100'}`}
              onClick={() => void togglePreferred(tp)}
            >
              {vi.topic[tp]}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">{t.preferredHint}</p>
      </section>

      {items && (
        <p className="text-sm text-muted" data-testid="lib-count">
          {t.count(shown.length, items.length)}
        </p>
      )}
      {items && shown.length === 0 && <p className="card text-center text-muted">{t.empty}</p>}

      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2" data-testid="lib-list">
        {shown.map((it) => (
          <li
            key={it.chunk.id}
            className={`card flex flex-col gap-2 !p-4 ${it.status === 'known' ? 'opacity-60' : ''}`}
          >
            <div className="flex items-start gap-2">
              <span className="text-xl" title={t.statusName[it.status]}>
                {it.status === 'known' ? '✓' : LEVEL_ICON[String(it.level ?? 0)]}
              </span>
              <div className="flex-1">
                <h3 className="font-semibold leading-snug">
                  <a href={`#/chunk/${encodeURIComponent(it.chunk.id)}`} className="hover:underline">
                    {it.chunk.chunk}
                  </a>
                </h3>
                <p className="text-sm text-muted">{chunkMeaning(it.chunk, currentLang())}</p>
              </div>
              {it.status !== 'learning' && (
                <button
                  type="button"
                  className="btn btn-ghost !px-3 !py-1 text-xs"
                  onClick={() => void toggleKnown(it)}
                  data-testid={`known-${it.chunk.id}`}
                >
                  {it.status === 'known' ? t.unmarkKnown : t.markKnown}
                </button>
              )}
            </div>
            <p className="text-sm italic text-ink/80">“{it.chunk.examples[0]?.en}”</p>
            <div className="flex flex-wrap gap-1.5">
              <span className="chip !bg-sky/15 !text-sky-700">{it.chunk.level}</span>
              <span className="chip">
                {t.pack} {it.chunk.pack}
              </span>
              {it.chunk.topics.map((tp) => (
                <span key={tp} className="chip">
                  {vi.topic[tp] ?? tp}
                </span>
              ))}
              <span className="chip ml-auto">{t.statusName[it.status]}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
