// Chủ đề nền: gắn data-theme lên <html>, ảnh nền qua biến --bg-image.
// Đọc localStorage ngay lúc mở trang (không nháy nền cũ); bản gốc nằm trong DB (themeStore),
// ảnh chỉ ở DB vì localStorage nhỏ. Trang extension dùng chung localStorage nên đổi ở app là
// side panel / popup đổi theo (sự kiện "storage").
import { themeStore } from '../data/sessionService';

export const THEMES = ['floral', 'hearts', 'stars', 'ocean', 'autumn', 'paws', 'plain', 'image'] as const;
export type ThemeId = (typeof THEMES)[number];

export interface ThemeConfig {
  id: ThemeId;
  /** Độ phủ trắng lên ảnh (0–0.8) để chữ dễ đọc */
  dim: number;
  /** Độ mờ ảnh, px (0–20) */
  blur: number;
}

export const DEFAULT_THEME: ThemeConfig = { id: 'floral', dim: 0.35, blur: 4 };
const LS_KEY = 'cuTheme';

let config: ThemeConfig = DEFAULT_THEME;
let imageUrl: string | null = null;
const listeners = new Set<(c: ThemeConfig) => void>();

const clamp = (v: unknown, lo: number, hi: number, d: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;

export function parseConfig(v: unknown): ThemeConfig {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<ThemeConfig>;
  return {
    id: THEMES.includes(o.id as ThemeId) ? (o.id as ThemeId) : DEFAULT_THEME.id,
    dim: clamp(o.dim, 0, 0.8, DEFAULT_THEME.dim),
    blur: clamp(o.blur, 0, 20, DEFAULT_THEME.blur),
  };
}

function apply(c: ThemeConfig): void {
  config = c;
  const root = document.documentElement;
  // Chưa có ảnh thì tạm hiện hoa lá thay vì nền trống
  root.dataset.theme = c.id === 'image' && !imageUrl ? 'floral' : c.id;
  root.style.setProperty('--bg-dim', String(c.dim));
  root.style.setProperty('--bg-blur', `${c.blur}px`);
  for (const l of listeners) l(c);
}

async function loadImage(): Promise<void> {
  const blob = await themeStore.getImage().catch(() => null);
  if (imageUrl) URL.revokeObjectURL(imageUrl);
  imageUrl = blob ? URL.createObjectURL(blob) : null;
  const root = document.documentElement;
  if (imageUrl) root.style.setProperty('--bg-image', `url("${imageUrl}")`);
  else root.style.removeProperty('--bg-image');
  apply(config);
}

const readLocal = (): ThemeConfig => {
  try {
    return parseConfig(JSON.parse(localStorage.getItem(LS_KEY) ?? 'null'));
  } catch {
    return DEFAULT_THEME;
  }
};

/** Gọi một lần khi mở trang (mount) */
export function initTheme(): void {
  apply(readLocal());
  if (config.id === 'image') void loadImage();
  // DB là bản gốc: localStorage có thể bị xoá riêng
  themeStore.getConfig().then(
    (v) => {
      if (v === undefined) return;
      const c = parseConfig(v);
      if (JSON.stringify(c) !== JSON.stringify(config)) {
        localStorage.setItem(LS_KEY, JSON.stringify(c));
        apply(c);
        if (c.id === 'image') void loadImage();
      }
    },
    () => {},
  );
  window.addEventListener('storage', (e) => {
    if (e.key !== LS_KEY) return;
    apply(readLocal());
    if (config.id === 'image') void loadImage();
  });
}

export const currentTheme = (): ThemeConfig => config;
export const hasImage = (): boolean => imageUrl !== null;

export function onTheme(l: (c: ThemeConfig) => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function setTheme(patch: Partial<ThemeConfig>): void {
  const c = parseConfig({ ...config, ...patch });
  localStorage.setItem(LS_KEY, JSON.stringify(c));
  apply(c);
  void themeStore.setConfig(c, new Date());
}

/** Thu ảnh về tối đa 2400 px cạnh dài, JPEG — ảnh điện thoại 5–10 MB còn vài trăm KB */
async function shrink(file: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k);
  const h = Math.round(bmp.height * k);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')?.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('không nén được ảnh'))), 'image/jpeg', 0.85),
  );
}

export async function setImage(file: Blob): Promise<void> {
  await themeStore.setImage(await shrink(file), new Date());
  setTheme({ id: 'image' });
  await loadImage();
}

export async function removeImage(): Promise<void> {
  await themeStore.clearImage();
  setTheme({ id: DEFAULT_THEME.id });
  await loadImage();
}
