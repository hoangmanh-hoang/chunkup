// Thư mục giả cho test sao lưu/đồng bộ (thay File System Access API)
import type { BackupDir } from '../../src/data/autoBackup';

export class FakeDir implements BackupDir {
  name = 'backups';
  files = new Map<string, string>();
  perm: PermissionState = 'granted';
  async permission() {
    return this.perm;
  }
  async requestPermission() {
    this.perm = 'granted';
    return this.perm;
  }
  async list() {
    return [...this.files.keys()];
  }
  async write(name: string, text: string) {
    this.files.set(name, text);
  }
  async read(name: string) {
    return this.files.get(name) ?? null;
  }
  async remove(name: string) {
    this.files.delete(name);
  }
}
