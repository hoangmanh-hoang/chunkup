import { useEffect, useRef, useState } from 'react';
import { vi } from '../strings.vi';
import {
  currentTheme,
  hasImage,
  onTheme,
  removeImage,
  setImage,
  setTheme,
  THEMES,
  type ThemeConfig,
  type ThemeId,
} from '../theme';

/** Bảng chọn chủ đề nền. Đổi là áp ngay lên cả trang (xem trước trực tiếp), không cần bấm lưu. */
export function ThemePicker({ onClose }: { onClose?: () => void }) {
  const t = vi.theme;
  const [cfg, setCfg] = useState<ThemeConfig>(currentTheme());
  const [img, setImg] = useState(hasImage());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(
    () =>
      onTheme((c) => {
        setCfg(c);
        setImg(hasImage());
      }),
    [],
  );

  const choose = (id: ThemeId) => {
    if (id === 'image' && !img) fileRef.current?.click();
    else setTheme({ id });
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    setErr('');
    try {
      await setImage(f);
    } catch {
      setErr(t.error);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-4" data-testid="theme-picker">
      <p className="text-sm text-muted">{t.intro}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {THEMES.map((id) => {
          const on = cfg.id === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => choose(id)}
              aria-pressed={on}
              data-testid={`theme-${id}`}
              className={`overflow-hidden rounded-2xl border-2 bg-white text-left shadow-sm transition-transform hover:-translate-y-0.5 ${
                on ? 'border-grape ring-2 ring-grape/30' : 'border-transparent'
              }`}
            >
              {id === 'image' ? (
                <div
                  className="flex h-20 items-center justify-center bg-gray-100 bg-cover bg-center text-2xl"
                  style={img ? { backgroundImage: 'var(--bg-image)' } : undefined}
                >
                  {!img && '＋'}
                </div>
              ) : (
                <div className="theme-swatch h-20" data-theme-preview={id} />
              )}
              <div className="px-3 py-2 text-sm font-semibold">{t.names[id]}</div>
            </button>
          );
        })}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0])}
        data-testid="theme-file"
      />
      {busy && <p className="text-sm text-muted">{t.loading}</p>}
      {err && <p className="text-sm text-coral">{err}</p>}

      {cfg.id === 'image' && img && (
        <div className="flex flex-col gap-3 rounded-2xl bg-white/70 p-3">
          <label className="flex items-center gap-3 text-sm">
            <span className="w-20 shrink-0">{t.dim}</span>
            <input
              type="range"
              min={0}
              max={0.8}
              step={0.05}
              value={cfg.dim}
              onChange={(e) => setTheme({ dim: Number(e.target.value) })}
              className="flex-1 accent-grape"
              data-testid="theme-dim"
            />
          </label>
          <label className="flex items-center gap-3 text-sm">
            <span className="w-20 shrink-0">{t.blur}</span>
            <input
              type="range"
              min={0}
              max={20}
              step={1}
              value={cfg.blur}
              onChange={(e) => setTheme({ blur: Number(e.target.value) })}
              className="flex-1 accent-grape"
              data-testid="theme-blur"
            />
          </label>
          <div className="flex gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
              {t.change}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => void removeImage()}>
              {t.remove}
            </button>
          </div>
        </div>
      )}

      {onClose && (
        <button type="button" className="btn btn-primary self-end" onClick={onClose}>
          {t.done}
        </button>
      )}
    </div>
  );
}

/** Hộp thoại nổi trên trang (mở từ nút 🎨 ở trang chủ) */
export function ThemeDialog({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/20 p-3 backdrop-blur-[2px] sm:items-center">
      <button type="button" aria-label={vi.theme.done} className="absolute inset-0 cursor-default" onClick={onClose} />
      <div
        role="dialog"
        aria-label={vi.theme.title}
        className="card pop-in relative max-h-[90vh] w-full max-w-2xl overflow-y-auto"
      >
        <h2 className="mb-2 text-lg font-bold">{vi.theme.title}</h2>
        <ThemePicker onClose={onClose} />
      </div>
    </div>
  );
}
