import { useEffect, useMemo, useRef, useState } from 'react';
import { isEnglish, isLikelyMale, isNatural, pickVoice, rankVoices } from '../../../src/core/text/voices';
import type { VoiceSettings } from '../../../src/core/types';
import { settingsRepo } from '../../../src/data/repositories';
import { browserTts } from '../../../src/services/tts';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.settingsVoice;
/**
 * Câu thử mặc định: dày đặc nối âm phụ âm + nguyên âm (pick‿it‿up, put‿it‿on, turn‿it‿off,
 * at‿eight‿o'clock, an‿hour‿ago) để nghe rõ khác biệt giữa "Đọc chậm" và "Nối âm bản xứ".
 */
const SAMPLE = "Pick it up, | put it on, | and turn it off | at eight o'clock | an hour ago.";
/** Chỉ đưa ra vài giọng gần mẫu nhất (docs/06 mục 1): chọn một lần, không phải duyệt cả trăm giọng */
const MAX_CANDIDATES = 4;

export function SettingsVoice() {
  const tts = useMemo(() => browserTts(), []);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | null>(null);
  const [voice, setVoice] = useState<VoiceSettings | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const [saved, setSaved] = useState('');
  const [sample, setSample] = useState(SAMPLE);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    settingsRepo.get().then(
      (s) => setVoice(s.voice),
      (e: unknown) => setSaved(String(e)),
    );
    tts.voices().then(setVoices);
    return () => tts.stop();
  }, [tts]);

  const english = useMemo(() => rankVoices((voices ?? []).filter(isEnglish)), [voices]);
  const candidates = useMemo(() => {
    const good = english.filter((v) => isNatural(v) && isLikelyMale(v));
    return showAll || good.length === 0 ? english : good.slice(0, MAX_CANDIDATES);
  }, [english, showAll]);
  const active = voice && voices ? pickVoice(voices, voice.name) : null;

  async function save(next: VoiceSettings) {
    setVoice(next);
    await settingsRepo.update({ voice: next }, new Date());
    setSaved(t.saved);
  }

  async function play(name: string, mode: VoiceSettings['mode']) {
    abort.current?.abort();
    const ac = new AbortController();
    abort.current = ac;
    setPlaying(`${name}|${mode}`);
    await tts.speak(sample, { name, mode }, ac.signal);
    if (abort.current === ac) setPlaying(null);
  }

  if (!voice) return null;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-6 py-8">
      <a href="#/" className="text-sm text-muted hover:text-ink">
        {vi.labData.back}
      </a>
      <h1 className="text-2xl font-bold">🔊 {t.title}</h1>

      <section className="card flex flex-col gap-3">
        <h2 className="font-semibold">{t.modeTitle}</h2>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted">{t.sampleLabel}</span>
          <textarea
            className="rounded-xl border border-line px-3 py-2 text-base"
            rows={2}
            value={sample}
            onChange={(e) => setSample(e.target.value)}
            data-testid="sample"
          />
          <span className="text-xs text-muted">{t.sampleHelp}</span>
        </label>
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t.modeTitle}>
          {(['slow', 'linked'] as const).map((m) => (
            <label
              key={m}
              className={`flex cursor-pointer flex-col gap-1 rounded-2xl border-2 p-4 ${voice.mode === m ? 'border-primary bg-primary/5' : 'border-line'}`}
            >
              <span className="flex items-center gap-2 font-semibold">
                <input
                  type="radio"
                  name="mode"
                  checked={voice.mode === m}
                  onChange={() => save({ ...voice, mode: m })}
                />
                {t.mode[m].name}
              </span>
              <span className="text-sm text-muted">{t.mode[m].desc}</span>
              <button
                type="button"
                className="btn btn-ghost mt-1 self-start !px-3 !py-1.5 text-sm"
                onClick={(e) => {
                  e.preventDefault();
                  void play(voice.name, m);
                }}
              >
                ▶ {t.listen}
              </button>
            </label>
          ))}
        </div>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-semibold">{t.voiceTitle}</h2>
        <p className="text-sm text-muted">{t.voiceHelp}</p>
        {voices === null && <p className="text-sm">{t.loading}</p>}
        {voices && english.length === 0 && <p className="text-sm text-coral">{t.noVoice}</p>}
        {voices && english.length > 0 && !english.some(isNatural) && <p className="text-sm">{t.noNatural}</p>}
        <ul className="flex flex-col gap-2" data-testid="voice-list">
          {candidates.map((v) => {
            const isActive = active?.name === v.name;
            return (
              <li
                key={v.name}
                className={`flex flex-wrap items-center gap-3 rounded-2xl border-2 px-4 py-3 ${isActive ? 'border-primary bg-primary/5' : 'border-line'}`}
              >
                <div className="flex-1">
                  <div className="font-medium">{v.name.replace(/^Microsoft /, '').replace(/ - English.*/, '')}</div>
                  <div className="text-xs text-muted">
                    {v.lang}
                    {isActive && (voice.name ? ` · ${t.chosen}` : ` · ${t.autoPicked}`)}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost !px-3 !py-1.5 text-sm"
                  onClick={() => void play(v.name, voice.mode)}
                  aria-pressed={playing === `${v.name}|${voice.mode}`}
                >
                  ▶ {t.listen}
                </button>
                <button
                  type="button"
                  className={`btn !px-3 !py-1.5 text-sm ${voice.name === v.name ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => save({ ...voice, name: v.name })}
                >
                  ⭐ {voice.name === v.name ? t.chosen : t.choose}
                </button>
              </li>
            );
          })}
        </ul>
        {english.length > candidates.length && (
          <button type="button" className="self-start text-sm text-muted underline" onClick={() => setShowAll(true)}>
            {t.showAll(english.length)}
          </button>
        )}
        {voice.name && (
          <button
            type="button"
            className="self-start text-sm text-muted underline"
            onClick={() => save({ ...voice, name: '' })}
          >
            {t.reset}
          </button>
        )}
      </section>
      {saved && (
        <p className="text-sm text-primary-dark" role="status">
          {saved}
        </p>
      )}
    </div>
  );
}
