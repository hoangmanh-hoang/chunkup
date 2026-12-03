import { useEffect, useState } from 'react';
import type { Settings } from '../../../src/core/types';
import { settingsRepo } from '../../../src/data/repositories';
import type { LookupPrefs } from '../../../src/services/lookup';
import { clearLookupCache, readPrefs, writePrefs } from '../../../src/services/lookupPrefs';
import { isPwa } from '../../../src/services/platform';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.lookup;

/** Mục "Tra từ trên web" trong Cài đặt › Dữ liệu (GĐ 8) */
export function LookupPrefsSection() {
  const [prefs, setPrefs] = useState<LookupPrefs | null>(null);
  const [translator, setTranslator] = useState<Settings['translator']>('free');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    readPrefs().then(setPrefs);
    settingsRepo.get().then((s) => setTranslator(s.translator));
  }, []);
  if (!prefs) return null;

  async function save() {
    if (!prefs) return;
    await writePrefs(prefs);
    await settingsRepo.update({ translator }, new Date());
    setMsg(t.prefsSaved);
  }

  const input = 'w-full rounded-2xl border-2 border-line px-3 py-2 text-sm outline-none focus:border-sky';
  return (
    <section className="card flex flex-col gap-3" data-testid="lookup-prefs">
      <h2 className="text-lg font-semibold">{t.prefsTitle}</h2>
      <p className="text-sm text-muted">{t.prefsIntro}</p>
      {/* Nhấp đúp chỉ có nghĩa với extension (bong bóng trên trang web) */}
      {!isPwa() && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={prefs.dblClick}
            onChange={(e) => setPrefs({ ...prefs, dblClick: e.target.checked })}
            data-testid="pref-dblclick"
          />
          {t.dblClick}
        </label>
      )}
      <fieldset className="flex flex-col gap-1 text-sm">
        <legend className="mb-1 font-semibold">{t.translator}</legend>
        {(['free', 'libraryOnly', 'azure'] as const).map((k) => (
          <label key={k} className="flex items-center gap-2">
            <input type="radio" name="translator" checked={translator === k} onChange={() => setTranslator(k)} />
            {t.translatorName[k]}
          </label>
        ))}
      </fieldset>
      {translator === 'azure' && (
        <div className="flex flex-col gap-2 text-sm">
          <label>
            {t.azureKey}
            <input
              type="password"
              autoComplete="off"
              className={input}
              value={prefs.azureKey}
              onChange={(e) => setPrefs({ ...prefs, azureKey: e.target.value })}
            />
          </label>
          <label>
            {t.azureRegion}
            <input
              className={input}
              value={prefs.azureRegion}
              onChange={(e) => setPrefs({ ...prefs, azureRegion: e.target.value })}
            />
          </label>
          <p className="text-xs text-muted">{t.azureNote}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" onClick={save} data-testid="pref-save">
          {t.savePrefs}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => clearLookupCache().then((n) => setMsg(t.cacheCleared(n)))}
        >
          {t.clearCache}
        </button>
      </div>
      {msg && (
        <p className="text-sm" role="status">
          {msg}
        </p>
      )}
    </section>
  );
}
