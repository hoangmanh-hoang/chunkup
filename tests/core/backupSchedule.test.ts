import { describe, expect, it } from 'vitest';
import { isBackupDue, pickToPrune } from '../../src/core/backup/schedule';
import { backupFileName } from '../../src/data/backup';

const NOW = new Date('2026-12-02T08:00:00.000Z');
const ago = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();

describe('isBackupDue', () => {
  it('chưa sao lưu lần nào: đến hạn', () => expect(isBackupDue(undefined, NOW)).toBe(true));
  it('6 ngày chưa, 7 ngày thì đến hạn', () => {
    expect(isBackupDue(ago(6.9), NOW)).toBe(false);
    expect(isBackupDue(ago(7), NOW)).toBe(true);
  });
  it('mốc hỏng hoặc ở tương lai (đồng hồ lùi): sao lưu luôn', () => {
    expect(isBackupDue('rác', NOW)).toBe(true);
    expect(isBackupDue(ago(-3), NOW)).toBe(true);
  });
});

describe('pickToPrune', () => {
  const names = Array.from({ length: 10 }, (_, i) => backupFileName(new Date(2026, 0, 1 + i * 7, 9, 5)));
  it('giữ 8 bản mới nhất, xoá 2 bản cũ nhất (không phụ thuộc thứ tự liệt kê)', () => {
    expect(pickToPrune([...names].reverse())).toEqual(names.slice(0, 2));
  });
  it('không đụng file lạ, bản an toàn, hay khi chưa đủ 8', () => {
    const extra = ['ghi-chu.txt', 'chunkup-safety-2020-01-01-0000.json', 'chunkup-backup-cu.json'];
    expect(pickToPrune([...names, ...extra])).toEqual(names.slice(0, 2));
    expect(pickToPrune(names.slice(0, 8))).toEqual([]);
  });
});
