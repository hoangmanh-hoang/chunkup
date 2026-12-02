import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import { settingsRepo } from '../../../src/data/repositories';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.reminder;

/** Mục "Giờ nhắc" trong Cài đặt › Dữ liệu (GĐ 10): tối đa 2 giờ (docs/03 mục 8) */
export function ReminderPrefs() {
  const [main, setMain] = useState('');
  const [rescue, setRescue] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    settingsRepo.get().then((s) => {
      setMain(s.goldenHours[0] ?? '');
      setRescue(s.goldenHours[1] ?? '');
    });
  }, []);

  async function save() {
    const hours = [main, rescue].filter((h) => /^\d{2}:\d{2}$/.test(h));
    await settingsRepo.update({ goldenHours: hours }, new Date());
    await browser.runtime.sendMessage({ type: 'RESCHEDULE' }).catch(() => {});
    setMsg(t.saved);
  }

  const input = 'rounded-2xl border-2 border-line px-3 py-1 outline-none focus:border-sky';
  return (
    <section className="card flex flex-col gap-3" data-testid="reminder-prefs">
      <h2 className="text-lg font-semibold">{t.settingsTitle}</h2>
      <p className="text-sm text-muted">{t.settingsIntro}</p>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2">
          {t.main1}
          <input type="time" className={input} value={main} onChange={(e) => setMain(e.target.value)} />
        </label>
        <label className="flex items-center gap-2">
          {t.rescue1}
          <input type="time" className={input} value={rescue} onChange={(e) => setRescue(e.target.value)} />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" onClick={save}>
          {t.save}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          data-testid="test-reminder"
          onClick={() =>
            browser.runtime.sendMessage({ type: 'TEST_REMINDER' }).then(
              () => setMsg(t.testSet),
              () => {},
            )
          }
        >
          {t.testBtn}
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
