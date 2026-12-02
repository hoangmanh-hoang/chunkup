// Lịch tự sao lưu (docs/08 GĐ 6). Hàm thuần: tên file mang ngày giờ nên sắp theo tên là sắp theo thời gian.

export const AUTO_BACKUP_DAYS = 7;
export const KEEP_BACKUPS = 8;
const DAY_MS = 86_400_000;
/** Chỉ đụng tới file app tự đặt tên; file người dùng bỏ vào thư mục thì không bao giờ xoá */
const AUTO_NAME = /^chunkup-backup-\d{4}-\d{2}-\d{2}-\d{4}\.json$/;

/** Đến hạn khi chưa từng sao lưu, đã đủ số ngày, hoặc đồng hồ máy lùi (lần trước ghi "ở tương lai") */
export function isBackupDue(lastAt: string | undefined, now: Date, days = AUTO_BACKUP_DAYS): boolean {
  if (!lastAt) return true;
  const last = Date.parse(lastAt);
  if (Number.isNaN(last) || last > now.getTime()) return true;
  return now.getTime() - last >= days * DAY_MS;
}

/** Tên file sao lưu tự động cần xoá để chỉ còn `keep` bản mới nhất */
export function pickToPrune(names: readonly string[], keep = KEEP_BACKUPS): string[] {
  const auto = names.filter((n) => AUTO_NAME.test(n)).sort();
  return auto.slice(0, Math.max(0, auto.length - keep));
}
