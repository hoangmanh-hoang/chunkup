import { useCallback, useEffect, useRef, useState } from 'react';
import type { Issue } from '../../../src/core/backup/integrity';
import type { BackupStatus } from '../../../src/data/autoBackup';
import { canPickDir, pickDir } from '../../../src/services/backupDir';
import { autoBackup, backupService } from '../../../src/services/backupService';
import { isPwa } from '../../../src/services/platform';
import { LanguageSection, ThemeSection } from '../../../src/ui/components/LangSwitch';
import { vi } from '../../../src/ui/strings.vi';
import { LookupPrefsSection } from './LookupPrefs';
import { ReminderPrefs } from './ReminderPrefs';
import { SyncSection } from './SyncSection';

const t = vi.dataSettings;
const when = (iso?: string) => (iso ? new Date(iso).toLocaleString('vi-VN') : '');

/** Cài đặt · Dữ liệu & sao lưu (docs/08 GĐ 6) */
export function SettingsData() {
  const [status, setStatus] = useState<BackupStatus | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<{ name: string; data: unknown } | null>(null);
  const [issues, setIssues] = useState<Issue[] | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => {
    autoBackup.status(new Date()).then(setStatus, (e: unknown) => setMsg(t.error(String(e))));
  }, []);
  useEffect(refresh, [refresh]);

  /** Chạy một thao tác, hiện kết quả hoặc lỗi, rồi làm mới trạng thái */
  async function run(fn: () => Promise<string>) {
    setBusy(true);
    try {
      setMsg(await fn());
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setMsg(t.error(e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
      refresh();
    }
  }

  const choose = () =>
    run(async () => {
      const now = new Date();
      await autoBackup.setDir(await pickDir(), now);
      const r = await autoBackup.backupNow(now);
      return t.backedUp(r.name, r.pruned.length);
    });
  const backupNow = () =>
    run(async () => {
      const r = await autoBackup.backupNow(new Date());
      return t.backedUp(r.name, r.pruned.length);
    });

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      setFile({ name: f.name, data: JSON.parse(await f.text()) });
      setMsg(t.fileReady(f.name));
    } catch (err) {
      setFile(null);
      setMsg(t.error(String(err)));
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-6 py-8" data-testid="settings-data">
      <a href="#/" className="text-sm text-muted hover:text-ink">
        {t.back}
      </a>
      <h1 className="text-2xl font-bold">💾 {t.title}</h1>
      <p className="text-muted">{t.intro}</p>

      <section className="card flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{t.folder}</h2>
        <p data-testid="backup-folder">📁 {status && status.kind !== 'no-dir' ? status.dirName : t.noFolder}</p>
        <p className="text-sm text-muted" data-testid="backup-last">
          {status?.lastAt ? t.lastAt(when(status.lastAt)) : t.never}
        </p>
        {status?.kind === 'need-permission' && <p className="text-sm text-sun">{t.needGrant}</p>}
        <div className="flex flex-wrap gap-3">
          {canPickDir() ? (
            <button type="button" className="btn btn-ghost" onClick={choose} disabled={busy}>
              {status?.kind === 'no-dir' ? t.choose : t.change}
            </button>
          ) : (
            <p className="text-sm text-muted">{t.cannotPick}</p>
          )}
          {status?.kind === 'need-permission' && <GrantButton disabled={busy} onDone={backupNow} />}
          {status?.kind === 'ok' && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={backupNow}
              disabled={busy}
              data-testid="backup-now"
            >
              {t.backupNow}
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            disabled={busy}
            onClick={() => run(async () => t.backedUp(await backupService.download(new Date()), 0))}
          >
            ⬇ {t.exportFile}
          </button>
        </div>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{t.importTitle}</h2>
        <p className="text-sm text-muted">{t.importHint}</p>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={onFile}
          data-testid="import-file"
        />
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-ghost" onClick={() => input.current?.click()} disabled={busy}>
            {t.pickFile}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || !file}
            data-testid="import-merge"
            onClick={() =>
              run(async () => {
                const r = await backupService.merge(file?.data);
                setFile(null);
                return t.merged(r.notes, r.cards, r.reviewLogs);
              })
            }
          >
            {t.merge}
          </button>
          <button
            type="button"
            className="btn btn-ghost !text-red-600"
            disabled={busy || !file}
            data-testid="import-replace"
            onClick={() => {
              if (!window.confirm(t.confirmReplace)) return;
              void run(async () => {
                const r = await backupService.replace(file?.data, new Date());
                setFile(null);
                return `${t.imported(r.notes, r.reviewLogs)} ${t.safetySaved(r.safety)}`;
              });
            }}
          >
            {t.replace}
          </button>
        </div>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{t.integrity}</h2>
        <div>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={busy}
            data-testid="check-integrity"
            onClick={() => backupService.integrity().then(setIssues, (e: unknown) => setMsg(t.error(String(e))))}
          >
            {t.check}
          </button>
        </div>
        {issues && (
          <div data-testid="integrity-result">
            {issues.length === 0 ? (
              <p className="text-primary">✓ {t.clean}</p>
            ) : (
              <>
                <p className="text-sun">{t.issues(issues.length)}</p>
                <ul className="list-disc pl-6 text-sm">
                  {issues.slice(0, 50).map((i) => (
                    <li key={`${i.kind}-${i.id}`}>
                      <code>{i.kind}</code> {i.detail}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </section>

      <LanguageSection />

      <ThemeSection />

      <SyncSection />

      {!isPwa() && <ReminderPrefs />}

      {!isPwa() && <LookupPrefsSection />}

      {msg && (
        <p className="text-sm" role="status" data-testid="data-status">
          {msg}
        </p>
      )}
    </div>
  );
}

/** Nút xin lại quyền ghi: phải gọi requestPermission ngay trong cú bấm */
export function GrantButton({
  disabled,
  onDone,
  label = t.grant,
}: {
  disabled?: boolean;
  onDone: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      className="btn btn-primary"
      disabled={disabled}
      onClick={async () => {
        if ((await autoBackup.requestPermission()) === 'granted') onDone();
      }}
    >
      {label}
    </button>
  );
}
