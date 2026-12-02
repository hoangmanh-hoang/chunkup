import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import { SHADOW_PENDING_KEY } from '../../src/services/messages';
import { ShadowPractice } from '../../src/ui/shadow/ShadowPractice';
import { vi } from '../../src/ui/strings.vi';

const t = vi.shadow;

/** Nhại theo trong side panel. Câu có thể đến từ nút "🎙 Nhại theo" của bong bóng tra từ. */
export function ShadowSection() {
  const [text, setText] = useState('');
  const [active, setActive] = useState('');

  useEffect(() => {
    const take = async () => {
      const v = (await browser.storage.local.get(SHADOW_PENDING_KEY))[SHADOW_PENDING_KEY] as string | undefined;
      if (!v) return;
      await browser.storage.local.remove(SHADOW_PENDING_KEY);
      setText(v);
      setActive(v);
    };
    void take();
    const onChange = (c: Record<string, unknown>) => {
      if (c[SHADOW_PENDING_KEY]) void take();
    };
    browser.storage.onChanged.addListener(onChange);
    return () => browser.storage.onChanged.removeListener(onChange);
  }, []);

  return (
    <section className="card flex flex-col gap-2" data-testid="shadow-section">
      <h2 className="font-semibold">{t.title}</h2>
      <p className="text-xs text-muted">{t.intro}</p>
      <textarea
        className="w-full rounded-2xl border-2 border-line px-3 py-2 text-sm outline-none focus:border-sky"
        rows={2}
        placeholder={t.sentence}
        value={text}
        onChange={(e) => setText(e.target.value)}
        data-testid="shadow-input"
      />
      <button
        type="button"
        className="btn btn-ghost self-start"
        disabled={!text.trim()}
        onClick={() => setActive(text.trim())}
        data-testid="shadow-start"
      >
        {t.start}
      </button>
      {active && <ShadowPractice chunked={active} />}
    </section>
  );
}
