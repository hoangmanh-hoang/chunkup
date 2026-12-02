import type { Settings } from './types';

/** Mặc định cũ (3 giờ nhắc) — để nhận ra cài đặt lưu từ trước khi đổi luật */
export const LEGACY_GOLDEN_HOURS = ['07:30', '12:30', '21:00'] as const;
export const MAX_REMINDERS = 2;

/**
 * Chuyển cài đặt lưu theo luật cũ sang luật mới, không làm mất lựa chọn của người dùng:
 * vẫn là mặc định cũ → dùng mặc định mới; người dùng tự chọn > 2 giờ → giữ 2 giờ đầu.
 */
export function migrateSettings(stored: Record<string, unknown>): Record<string, unknown> {
  const hours = stored.goldenHours;
  if (!Array.isArray(hours) || hours.length <= MAX_REMINDERS) return stored;
  const legacy = hours.length === LEGACY_GOLDEN_HOURS.length && hours.every((h, i) => h === LEGACY_GOLDEN_HOURS[i]);
  return { ...stored, goldenHours: legacy ? [...DEFAULT_SETTINGS.goldenHours] : hours.slice(0, MAX_REMINDERS) };
}

/** Giá trị mặc định đã chốt (TIEN-DO.md, docs/02 mục 4, docs/06 mục 1) */
export const DEFAULT_SETTINGS: Settings = {
  model: 'FSRS-6',
  retention: { recognize: 0.85, cloze: 0.85, produce: 0.9 },
  dailyBudgetMin: 30,
  newCap: 10,
  dayStartsAtHour: 4,
  // Tối đa 2 giờ nhắc: [0] nhắc chính, [1] nhắc "cứu" chỉ khi hôm đó chưa học
  // (báo cáo nghiên cứu 2026-12-02, đề xuất #8). Giờ nhắc là mốc thói quen, không phải giờ "tối ưu".
  goldenHours: ['19:30', '21:30'],
  retireOnMastery: true,
  recheckBelowR: 0.8,
  voice: { name: '', mode: 'slow' },
  sounds: { enabled: true, volume: 0.4 },
  // Chưa có key Azure thì chỉ tra được trong thư viện
  translator: 'libraryOnly',
  preferredTopics: [],
};
