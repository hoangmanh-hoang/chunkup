import { useEffect, useState } from 'react';
import type { BackupStatus } from '../../src/data/autoBackup';
import { autoBackup, backupService } from '../../src/services/backupService';
import { vi } from '../../src/ui/strings.vi';
import { GrantButton } from './pages/SettingsData';

const t = vi.backupBanner;

/**
 * Mở trang chủ: đến hạn và có quyền thì tự sao lưu im lặng.
 * Không được thì hiện một thanh nhắc với đúng một nút cần bấm.
 */
export function BackupBanner() {
  const [status, setStatus] = useState<BackupStatus | null>(null);
  const [done, setDone] = useState('');

  useEffect(() => {
    const now = new Date();
    autoBackup
      .runIfDue(now)
      .then((r) => {
        if (r) setDone(t.done(r.name));
        return autoBackup.status(now);
      })
      .then(setStatus, () => setStatus(null));
  }, []);

  const finish = (name: string) => {
    setDone(t.done(name));
    setStatus(null);
  };

  if (done) {
    return (
      <p className="text-center text-sm text-muted" data-testid="backup-done">
        💾 {done}
      </p>
    );
  }
  if (!status?.due) return null;
  return (
    <div
      className="card flex flex-wrap items-center gap-3 !border-amber-300 !bg-amber-50 !p-4"
      data-testid="backup-banner"
    >
      <span className="flex-1">💾 {t.due}</span>
      {status.kind === 'need-permission' && (
        <GrantButton label={t.grant} onDone={() => autoBackup.backupNow(new Date()).then((r) => finish(r.name))} />
      )}
      {status.kind === 'no-dir' && (
        <>
          <a href="#/settings/data" className="btn btn-ghost">
            {t.noDir}
          </a>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => backupService.download(new Date()).then(finish)}
          >
            ⬇ {t.download}
          </button>
        </>
      )}
    </div>
  );
}
