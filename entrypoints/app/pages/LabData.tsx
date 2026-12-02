import { useCallback, useEffect, useState } from 'react';
import { backupFileName, type TableCount } from '../../../src/data/backup';
import { backupRepo } from '../../../src/data/repositories';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.labData;

/** Tải một chuỗi về máy bằng thẻ <a download>: không cần quyền "downloads" */
function saveText(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  // Đợi trình duyệt bắt đầu tải rồi mới thu hồi URL
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function LabData() {
  const [counts, setCounts] = useState<TableCount[] | null>(null);
  const [status, setStatus] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => {
    backupRepo.countTables().then(setCounts, (e: unknown) => setStatus(t.error(String(e))));
  }, []);
  useEffect(refresh, [refresh]);

  async function onExport() {
    setBusy(true);
    setStatus(t.exporting);
    try {
      const now = new Date();
      const text = JSON.stringify(await backupRepo.exportAll(now));
      const name = backupFileName(now);
      saveText(name, text);
      setStatus(t.exported(name, Math.ceil(new Blob([text]).size / 1024)));
    } catch (e) {
      setStatus(t.error(String(e)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-6 py-8">
      <a href="#/" className="text-sm text-muted hover:text-ink">
        {t.back}
      </a>
      <h1 className="text-2xl font-bold">🧪 {t.title}</h1>
      <p className="text-muted">{t.intro}</p>

      <div className="card !p-0 overflow-hidden">
        <table className="w-full text-left" data-testid="table-counts">
          <thead className="bg-gray-50 text-sm text-muted">
            <tr>
              <th className="px-5 py-3 font-medium">{t.table}</th>
              <th className="px-5 py-3 text-right font-medium">{t.total}</th>
              <th className="px-5 py-3 text-right font-medium">{t.deleted}</th>
            </tr>
          </thead>
          <tbody>
            {(counts ?? []).map((c) => (
              <tr key={c.table} className="border-t border-line">
                <td className="px-5 py-3">
                  {t.tables[c.table]} <code className="text-xs text-muted">{c.table}</code>
                </td>
                <td className="px-5 py-3 text-right text-lg font-semibold tabular-nums" data-table={c.table}>
                  {c.total}
                </td>
                <td className="px-5 py-3 text-right tabular-nums text-muted">{c.deleted || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" onClick={onExport} disabled={busy}>
          ⬇ {t.export}
        </button>
        <button type="button" className="btn btn-ghost" onClick={refresh}>
          ↻ {t.refresh}
        </button>
      </div>
      {status && (
        <p className="text-sm" data-testid="status">
          {status}
        </p>
      )}
    </div>
  );
}
