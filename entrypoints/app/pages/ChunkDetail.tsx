import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { chunkMeaning, chunkPattern, translation, wordMeaning } from '../../../src/core/lang';
import { contentFromLibrary, locateChunk, type StudyContent } from '../../../src/core/session/prompt';
import { LEVEL_ICON } from '../../../src/core/session/summary';
import type { VoiceSettings } from '../../../src/core/types';
import type { ChunkDetail as Detail } from '../../../src/data/library';
import { settingsRepo } from '../../../src/data/repositories';
import { sessionService } from '../../../src/data/sessionService';
import { browserTts } from '../../../src/services/tts';
import { currentLang } from '../../../src/ui/lang';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.chunk;

function Marked({ sentence, content }: { sentence: string; content: StudyContent }) {
  const loc = locateChunk(sentence, content);
  if (!loc) return <>{sentence}</>;
  return (
    <>
      {sentence.slice(0, loc.whole.start)}
      <mark className="rounded-md bg-primary/15 px-1 font-semibold text-ink">
        {sentence.slice(loc.whole.start, loc.whole.end)}
      </mark>
      {sentence.slice(loc.whole.end)}
    </>
  );
}

/** Nút nghe: 🔊 đọc tự nhiên, 🐢 đọc chậm theo cụm */
function SayButtons({
  text,
  slow,
  speak,
}: {
  text: string;
  slow: boolean;
  speak: (text: string, mode?: VoiceSettings['mode']) => void;
}) {
  return (
    <span className="inline-flex gap-1 align-middle">
      <button type="button" onClick={() => speak(text, 'linked')} aria-label={t.listen} title={t.listen}>
        🔊
      </button>
      {slow && (
        <button type="button" onClick={() => speak(text, 'slow')} aria-label={t.listenSlow} title={t.listenSlow}>
          🐢
        </button>
      )}
    </span>
  );
}

/** Màn Chi tiết cụm: 7 tab theo docs/07 mục 3.3 */
export function ChunkDetail({ id }: { id: string }) {
  const tts = useMemo(() => browserTts(), []);
  const [detail, setDetail] = useState<Detail | null | undefined>(undefined);
  const [voice, setVoice] = useState<VoiceSettings | null>(null);
  const [tab, setTab] = useState(1);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    sessionService.chunkDetail(id).then(setDetail, () => setDetail(null));
    settingsRepo.get().then((s) => setVoice(s.voice));
    return () => tts.stop();
  }, [id, tts]);

  const speak = useCallback(
    (text: string, mode?: VoiceSettings['mode']) => {
      if (!voice) return;
      abort.current?.abort();
      const ac = new AbortController();
      abort.current = ac;
      void tts.speak(text, mode ? { ...voice, mode } : voice, ac.signal);
    },
    [voice, tts],
  );

  if (detail === undefined) return null;
  if (detail === null) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-8">
        <a href="#/library" className="text-sm text-muted">
          {t.back}
        </a>
        <p className="card mt-4">{t.notFound}</p>
      </div>
    );
  }
  const c = detail.item.chunk;
  const lang = currentLang();
  // Chế độ English: câu dịch và ghi chú tiếng Việt bị ẩn (tr trả rỗng)
  const tr = (s?: string) => translation(s, lang);
  const content = contentFromLibrary(c, lang);

  const panels = [
    // Từ
    <div key="word" className="flex flex-col gap-2">
      <p className="text-2xl font-bold">
        {c.headword} <SayButtons text={c.headword} slow={false} speak={speak} />
      </p>
      <p className="text-muted">
        {c.ipa && <span className="mr-2 font-mono">{c.ipa}</span>}
        {t.pos[c.pos] ?? c.pos}
      </p>
      <p>
        <span className="text-muted">{t.meaning}:</span> {wordMeaning(c, lang)}
      </p>
    </div>,
    // Cụm
    <div key="chunk" className="flex flex-col gap-3">
      <p className="text-xl font-semibold">
        {c.chunk} <SayButtons text={c.chunk} slow={false} speak={speak} />
      </p>
      <p>{chunkMeaning(c, lang)}</p>
      <h3 className="text-sm text-muted">{t.examples}</h3>
      {c.examples.map((e) => (
        <div key={e.en} className="rounded-2xl bg-cream p-3">
          <Marked sentence={e.en} content={content} /> <SayButtons text={e.chunked ?? e.en} slow speak={speak} />
          {tr(e.vi) && <div className="text-sm text-muted">{tr(e.vi)}</div>}
        </div>
      ))}
    </div>,
    // Cấu trúc
    <div key="frame" className="flex flex-col gap-3">
      <p>
        <span className="text-muted">{t.pattern}:</span>{' '}
        <code className="rounded bg-gray-100 px-2 py-1 text-base">{chunkPattern(c, lang)}</code>
      </p>
      <p>
        <span className="text-muted">{t.kind}:</span> {t.type[c.type] ?? c.type}
      </p>
      {tr(c.notes_vi) && (
        <p className="rounded-2xl bg-cream p-3">
          <span className="text-muted">{t.notes}:</span> {c.notes_vi}
        </p>
      )}
    </div>,
    // Biến đổi
    <div key="var" className="flex flex-col gap-2">
      {c.variations.map((v) => (
        <div key={v.en} className="rounded-2xl bg-cream p-3">
          <span className="chip mr-2">{vi.variationLabel[v.label] ?? v.label}</span>
          {v.en} <SayButtons text={v.en} slow speak={speak} />
          {tr(v.vi) && <div className="text-sm text-muted">{tr(v.vi)}</div>}
        </div>
      ))}
    </div>,
    // Dễ nhầm
    <div key="contrast" className="flex flex-col gap-2">
      {(c.contrast ?? []).length === 0 && <p className="text-muted">{t.noContrast}</p>}
      {(c.contrast ?? []).map((x) => (
        <div key={x.chunk} className="rounded-2xl bg-cream p-3">
          <p className="font-semibold">
            {x.chunk}{' '}
            <span className="font-normal text-muted">— {lang === 'en' ? (x.meaning_en ?? '') : x.meaning_vi}</span>
          </p>
          <p>
            {x.example.en} <SayButtons text={x.example.en} slow speak={speak} />
          </p>
          {tr(x.example.vi) && <p className="text-sm text-muted">{tr(x.example.vi)}</p>}
          {tr(x.note_vi) && <p className="mt-1 text-sm">💡 {x.note_vi}</p>}
        </div>
      ))}
    </div>,
    // Lỗi hay gặp — câu sai KHÔNG đọc thành tiếng (báo cáo nghiên cứu, câu 6)
    <div key="errors" className="flex flex-col gap-2">
      {(c.common_errors ?? []).length === 0 && <p className="text-muted">{t.noErrors}</p>}
      {(c.common_errors ?? []).map((x) => (
        <div key={x.wrong} className="rounded-2xl bg-cream p-3">
          <p>
            <span className="chip mr-2 !bg-coral/10 !text-coral">{t.wrong}</span>
            <span className="text-muted line-through">{x.wrong}</span>
          </p>
          <p>
            <span className="chip mr-2 !bg-primary/10 !text-primary-dark">{t.right}</span>
            {x.right} <SayButtons text={x.right} slow speak={speak} />
          </p>
          {tr(x.note_vi) && <p className="mt-1 text-sm">💡 {x.note_vi}</p>}
        </div>
      ))}
      {(c.common_errors ?? []).length > 0 && <p className="text-xs text-muted">{t.wrongNotRead}</p>}
    </div>,
    // Câu của tôi
    <div key="own" className="flex flex-col gap-2">
      {detail.ownExamples.length === 0 && <p className="text-muted">{t.noOwn}</p>}
      {detail.ownExamples.map((e) => (
        <div key={e.en} className="rounded-2xl bg-cream p-3">
          {e.en} <SayButtons text={e.en} slow speak={speak} />
          {tr(e.vi) && <div className="text-sm text-muted">{tr(e.vi)}</div>}
        </div>
      ))}
    </div>,
  ];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-6 py-8">
      <a href="#/library" className="text-sm text-muted hover:text-ink">
        {t.back}
      </a>
      <header className="flex items-start gap-3">
        <span className="text-3xl">
          {detail.item.status === 'known' ? '✓' : LEVEL_ICON[String(detail.item.level ?? 0)]}
        </span>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{c.chunk}</h1>
          <p className="text-muted">{chunkMeaning(c, lang)}</p>
        </div>
        <span className="chip !bg-sky/15 !text-sky-700">{c.level}</span>
        <span className="chip">{vi.library.statusName[detail.item.status]}</span>
      </header>
      <div className="flex flex-wrap gap-1" role="tablist">
        {t.tabs.map((name, i) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={tab === i}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${tab === i ? 'bg-primary text-white' : 'bg-gray-100 text-ink hover:bg-gray-200'}`}
            onClick={() => setTab(i)}
            data-testid={`tab-${i}`}
          >
            {name}
          </button>
        ))}
      </div>
      <section className="card" role="tabpanel" data-testid="tabpanel">
        {panels[tab]}
      </section>
    </div>
  );
}
