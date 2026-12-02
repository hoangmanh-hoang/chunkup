import { describe, expect, it } from 'vitest';
import { vi } from '../../src/ui/strings.vi';

const BS = String.fromCharCode(92); // dấu \ — viết qua mã ký tự để không bị công cụ nào nuốt mất

describe('Chuỗi giao diện có đường dẫn Windows', () => {
  // Đã từng mất hết dấu \ (hiện "D:ChunkUpdatalibrary") — giữ test này để không tái diễn
  it('giữ nguyên dấu \\ trong đường dẫn', () => {
    expect(vi.drafts.exportHint('A-A2.json')).toContain(['D:', 'ChunkUp', 'data', 'library'].join(BS));
    expect(vi.labData.exported('x.json', 1)).toContain(['D:', 'ChunkUp', 'backups'].join(BS));
    expect(vi.dataSettings.intro).toContain(['D:', 'ChunkUp', 'backups'].join(BS));
  });
});
