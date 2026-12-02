import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import starter from '../../data/seed/starter-sample.json';
import { type BackupDir, LAST_KEY, makeAutoBackup } from '../../src/data/autoBackup';
import { backupFileName, backupSchema, exportAll } from '../../src/data/backup';
import { ChunkUpDB } from '../../src/data/db';
import { ensureLibrary } from '../../src/data/seed';

const NOW = new Date('2026-12-02T08:00:00.000Z');
const DAY = 86_400_000;
const dbs: ChunkUpDB[] = [];
let n = 0;
afterEach(async () => {
  for (const db of dbs.splice(0)) await db.delete();
});

/** Thư mục giả: lưu file trong Map, quyền đổi được */
class FakeDir implements BackupDir {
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
  async remove(name: string) {
    this.files.delete(name);
  }
}

async function setup() {
  const db = new ChunkUpDB(`auto-${n++}`);
  dbs.push(db);
  await ensureLibrary(db, NOW, starter);
  const dir = new FakeDir();
  // DB lưu một "handle" giả; wrap trả thư mục giả khi có handle
  const ab = makeAutoBackup(db, (raw) => (raw ? dir : undefined));
  return { db, dir, ab };
}

describe('Tự sao lưu (GĐ 6)', () => {
  it('chưa chọn thư mục: báo no-dir, không ghi gì', async () => {
    const { ab } = await setup();
    expect(await ab.status(NOW)).toEqual({ kind: 'no-dir', due: true, lastAt: undefined });
    expect(await ab.runIfDue(NOW)).toBeNull();
  });

  it('có thư mục: mở app lần đầu thì sao lưu, 7 ngày sau mới sao lưu lại', async () => {
    const { ab, dir, db } = await setup();
    await ab.setDir({ kind: 'directory' }, NOW);
    expect((await ab.runIfDue(NOW))?.name).toBe(backupFileName(NOW));
    expect(dir.files.size).toBe(1);
    const [text] = dir.files.values();
    expect(backupSchema.safeParse(JSON.parse(text as string)).success).toBe(true);
    // File sao lưu không chứa handle thư mục hay mốc giờ của riêng máy này
    expect(text).not.toContain('local:');
    expect(await ab.runIfDue(new Date(NOW.getTime() + 6 * DAY))).toBeNull();
    expect(await ab.runIfDue(new Date(NOW.getTime() + 7 * DAY))).not.toBeNull();
    expect((await db.settings.get(LAST_KEY))?.value).toBe(new Date(NOW.getTime() + 7 * DAY).toISOString());
  });

  it('giữ 8 bản mới nhất, không xoá file lạ', async () => {
    const { ab, dir } = await setup();
    await ab.setDir({ kind: 'directory' }, NOW);
    dir.files.set('ghi-chu.txt', 'x');
    for (let w = 0; w < 11; w++) await ab.backupNow(new Date(NOW.getTime() + w * 7 * DAY));
    const names = [...dir.files.keys()].filter((k) => k.startsWith('chunkup-backup-'));
    expect(names).toHaveLength(8);
    expect(dir.files.has('ghi-chu.txt')).toBe(true);
  });

  it('mất quyền ghi: báo need-permission, không sao lưu, cấp lại quyền thì sao lưu được', async () => {
    const { ab, dir } = await setup();
    await ab.setDir({ kind: 'directory' }, NOW);
    dir.perm = 'prompt';
    expect(await ab.status(NOW)).toMatchObject({ kind: 'need-permission', due: true, dirName: 'backups' });
    expect(await ab.runIfDue(NOW)).toBeNull();
    await expect(ab.backupNow(NOW)).rejects.toThrow('quyền');
    await dir.requestPermission();
    expect(await ab.runIfDue(NOW)).not.toBeNull();
  });

  it('bản an toàn: ghi vào thư mục với tên chunkup-safety-, không bị dọn theo bản tự động', async () => {
    const { ab, dir, db } = await setup();
    await ab.setDir({ kind: 'directory' }, NOW);
    const name = await ab.saveSafety(await exportAll(db, NOW), NOW);
    expect(name).toMatch(/^chunkup-safety-/);
    for (let w = 0; w < 10; w++) await ab.backupNow(new Date(NOW.getTime() + w * 7 * DAY));
    expect(dir.files.has(name as string)).toBe(true);
  });
});
