// Bọc File System Access API của trình duyệt thành BackupDir. Không cần quyền extension nào:
// người dùng tự chọn thư mục (vd. D:\ChunkUp\backups) qua hộp thoại của trình duyệt.
import type { BackupDir } from '../data/autoBackup';

interface PermissionHandle {
  queryPermission(o: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission(o: { mode: 'readwrite' }): Promise<PermissionState>;
}
type DirHandle = FileSystemDirectoryHandle & Partial<PermissionHandle>;

export const canPickDir = (): boolean => typeof window !== 'undefined' && 'showDirectoryPicker' in window;

/** Mở hộp thoại chọn thư mục; trả handle thô để lưu vào IndexedDB */
export async function pickDir(id = 'chunkup-backup'): Promise<FileSystemDirectoryHandle> {
  const w = window as unknown as {
    showDirectoryPicker(o: { id: string; mode: 'readwrite' }): Promise<FileSystemDirectoryHandle>;
  };
  return w.showDirectoryPicker({ id, mode: 'readwrite' });
}

export function wrapDir(raw: unknown): BackupDir | undefined {
  if (!raw || typeof raw !== 'object' || (raw as { kind?: string }).kind !== 'directory') return undefined;
  const h = raw as DirHandle;
  // Thư mục riêng của trang (OPFS, dùng khi test) không có hàm hỏi quyền: luôn ghi được
  const query = async () => (h.queryPermission ? h.queryPermission({ mode: 'readwrite' }) : 'granted');
  return {
    name: h.name,
    permission: query,
    requestPermission: async () => (h.requestPermission ? h.requestPermission({ mode: 'readwrite' }) : 'granted'),
    async list() {
      const names: string[] = [];
      for await (const key of (h as unknown as { keys(): AsyncIterable<string> }).keys()) names.push(key);
      return names;
    },
    async write(name, text) {
      const file = await h.getFileHandle(name, { create: true });
      const w = await file.createWritable();
      await w.write(text);
      await w.close();
    },
    async read(name) {
      try {
        return await (await (await h.getFileHandle(name)).getFile()).text();
      } catch {
        return null;
      }
    },
    async remove(name) {
      await h.removeEntry(name);
    },
  };
}
