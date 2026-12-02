import { useCallback, useEffect, useState } from 'react';
import { canPickDir, pickDir } from '../../../src/services/backupDir';
import { shareOrDownload, syncService } from '../../../src/services/backupService';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.sync;
type Status = Awaited<ReturnType<typeof syncService.status>>;

/**
 * Đồng bộ máy tính ↔ điện thoại qua OneDrive (GĐ 11d).
 * - Máy tính (Edge): chọn thư mục OneDrive một lần, sau đó chỉ cần bấm "Đồng bộ ngay".
 * - Điện thoại (Chrome Android không chọn thư mục được): gửi file qua bảng Chia sẻ, mở file máy tính bằng hộp chọn file.
 */
export function SyncSection() {
  const [st, setSt] = useState<Status | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(() => syncService.status().then(setSt), []);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const run = async (f: () => Promise<string>) => {
    setBusy(true);
    setMsg('');
    try {
      setMsg(await f());
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') setMsg(t.error(String((e as Error)?.message ?? e)));
    } finally {
      setBusy(false);
      void refresh();
    }
  };

  const merged = (m: { notes: number; cards: number; reviewLogs: number } | null) =>
    m ? t.done(m.notes, m.cards, m.reviewLogs) : t.noOther;

  const phone = syncService.device === 'phone' || !canPickDir();
  return (
    <section className="card flex flex-col gap-3" data-testid="sync-section">
      <h2 className="text-lg font-semibold">{phone ? t.titlePhone : t.title}</h2>
      <p className="text-sm text-muted">{t.intro}</p>

      {!phone && (
        <>
          {st?.dirName ? (
            <p className="text-sm" data-testid="sync-folder">
              📁 {t.folder(st.dirName)}
            </p>
          ) : (
            <p className="text-sm text-muted">{t.pickHint}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-ghost"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await syncService.setDir(await pickDir('chunkup-sync'), new Date());
                  return '';
                })
              }
            >
              {st?.dirName ? t.changeDir : t.pickDir}
            </button>
            {st?.dirName && st.permission !== 'granted' && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() =>
                  run(async () => {
                    await syncService.requestPermission();
                    return '';
                  })
                }
              >
                {t.grant}
              </button>
            )}
            {st?.dirName && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy || st.permission !== 'granted'}
                data-testid="sync-now"
                onClick={() => run(async () => merged((await syncService.syncNow(new Date())).merged))}
              >
                {t.syncNow}
              </button>
            )}
          </div>
        </>
      )}

      {phone && (
        <div className="flex flex-col gap-3 text-sm">
          <div>
            <p className="mb-1 font-semibold">{t.phoneStep2}</p>
            <label className="btn btn-primary cursor-pointer">
              {t.phonePick}
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                data-testid="sync-pick"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  void run(async () => {
                    if (f.name.includes('chunkup-sync-phone')) throw new Error(t.wrongFile);
                    const m = await syncService.mergeData(JSON.parse(await f.text()));
                    await syncService.markSynced(new Date());
                    return merged(m);
                  });
                }}
              />
            </label>
            <p className="mt-1 text-xs text-muted">{t.phonePickHint}</p>
          </div>
          <div>
            <p className="mb-1 font-semibold">{t.phoneStep1}</p>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={busy}
              data-testid="sync-send"
              onClick={() =>
                run(async () => {
                  const { name, text } = await syncService.exportText(new Date());
                  return t.phoneSent(await shareOrDownload(name, text));
                })
              }
            >
              {t.phoneSend}
            </button>
          </div>
        </div>
      )}

      <p className="text-xs text-muted" data-testid="sync-last">
        {st?.lastAt ? t.last(new Date(st.lastAt).toLocaleString('vi-VN')) : t.never}
      </p>
      {msg && (
        <p className="text-sm" role="status" data-testid="sync-status">
          {msg}
        </p>
      )}
    </section>
  );
}
