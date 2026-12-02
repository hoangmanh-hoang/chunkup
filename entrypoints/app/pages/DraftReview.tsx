import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { checkChunk, unchunk } from '../../../src/core/library/validate';
import { contentFromLibrary, locateChunk } from '../../../src/core/session/prompt';
import type { LibraryChunk, VoiceSettings } from '../../../src/core/types';
import type { DraftEntry, DraftFile } from '../../../src/data/drafts';
import { settingsRepo } from '../../../src/data/repositories';
import { draftService } from '../../../src/data/sessionService';
import { browserTts } from '../../../src/services/tts';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.drafts;
type Filter = 'pending' | 'accepted' | 'rejected' | 'all';

/** Tải một chuỗi về máy bằng thẻ <a download> (không cần quyền "downloads") */
function saveText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** "2026-12-02-A-A2.json" → "A-A2.json" (tên file trong data/library/) */
const libraryFileName = (draftFile: string) => draftFile.replace(/^\d{4}-\d{2}-\d{2}-/, '');

function Marked({ chunk, sentence }: { chunk: LibraryChunk; sentence: string }) {
  const loc = locateChunk(sentence, contentFromLibrary(chunk));
  if (!loc) return <>{sentence}</>;
  return (
    <>
      {sentence.slice(0, loc.whole.start)}
      <mark className="rounded-md bg-primary/15 px-1 font-semibold">
        {sentence.slice(loc.whole.start, loc.whole.end)}
      </mark>
      {sentence.slice(loc.whole.end)}
    </>
  );
}

/** Form sửa gọn các trường hay cần sửa; JSON cho mọi thứ còn lại */
function EditForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: LibraryChunk;
  onSave: (c: unknown) => Promise<string[] | null>;
  onCancel: () => void;
}) {
  const [c, setC] = useState<LibraryChunk>(initial);
  const [json, setJson] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const input = 'w-full rounded-xl border border-line px-3 py-2 text-sm focus:border-primary focus:outline-none';
  const f = t.fields;

  async function save() {
    let value: unknown = c;
    if (json !== null) {
      try {
        value = JSON.parse(json);
      } catch (e) {
        setErrors([`JSON: ${String(e)}`]);
        return;
      }
    }
    const check = checkChunk(value);
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }
    setErrors((await onSave(check.chunk)) ?? []);
  }

  return (
    <div className="flex flex-col gap-3 border-t border-line pt-3" data-testid="edit-form">
      {json === null ? (
        <>
          <label className="text-xs text-muted">
            {f.meaningChunk}
            <input
              className={input}
              value={c.meaning_vi_chunk}
              onChange={(e) => setC({ ...c, meaning_vi_chunk: e.target.value })}
            />
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-xs text-muted">
              {f.meaningWord}
              <input
                className={input}
                value={c.meaning_vi}
                onChange={(e) => setC({ ...c, meaning_vi: e.target.value })}
              />
            </label>
            <label className="text-xs text-muted">
              {f.pattern}
              <input className={input} value={c.pattern} onChange={(e) => setC({ ...c, pattern: e.target.value })} />
            </label>
          </div>
          <p className="text-xs text-muted">{f.examples}</p>
          {c.examples.map((ex, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: ô nhập theo vị trí; lấy nội dung làm key sẽ mất con trỏ khi gõ
            <div key={`ex-${i}`} className="grid gap-2 sm:grid-cols-2">
              <input
                className={input}
                value={ex.chunked ?? ex.en}
                onChange={(e) => {
                  const chunked = e.target.value;
                  const examples = c.examples.map((x, k) => (k === i ? { ...x, chunked, en: unchunk(chunked) } : x));
                  setC({ ...c, examples });
                }}
                data-testid={`edit-ex-${i}`}
              />
              <input
                className={input}
                placeholder={f.vi}
                value={ex.vi}
                onChange={(e) =>
                  setC({ ...c, examples: c.examples.map((x, k) => (k === i ? { ...x, vi: e.target.value } : x)) })
                }
              />
            </div>
          ))}
          <p className="text-xs text-muted">{f.variations}</p>
          {c.variations.map((v, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: ô nhập theo vị trí; lấy nội dung làm key sẽ mất con trỏ khi gõ
            <div key={`var-${i}`} className="grid gap-2 sm:grid-cols-2">
              <input
                className={input}
                value={v.en}
                onChange={(e) =>
                  setC({ ...c, variations: c.variations.map((x, k) => (k === i ? { ...x, en: e.target.value } : x)) })
                }
              />
              <input
                className={input}
                value={v.vi}
                onChange={(e) =>
                  setC({ ...c, variations: c.variations.map((x, k) => (k === i ? { ...x, vi: e.target.value } : x)) })
                }
              />
            </div>
          ))}
          {(c.common_errors ?? []).length > 0 && <p className="text-xs text-muted">{f.errors}</p>}
          {(c.common_errors ?? []).map((er, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: ô nhập theo vị trí; lấy nội dung làm key sẽ mất con trỏ khi gõ
            <div key={`err-${i}`} className="grid gap-2 sm:grid-cols-3">
              {(['wrong', 'right', 'note_vi'] as const).map((k) => (
                <input
                  key={k}
                  className={input}
                  placeholder={k === 'wrong' ? f.wrong : k === 'right' ? f.right : f.note}
                  value={er[k] ?? ''}
                  onChange={(e) =>
                    setC({
                      ...c,
                      common_errors: (c.common_errors ?? []).map((x, j) =>
                        j === i ? { ...x, [k]: e.target.value } : x,
                      ),
                    })
                  }
                />
              ))}
            </div>
          ))}
          <button
            type="button"
            className="self-start text-xs text-muted underline"
            onClick={() => setJson(JSON.stringify(c, null, 1))}
          >
            {f.json}
          </button>
        </>
      ) : (
        <textarea
          className={`${input} font-mono`}
          rows={18}
          value={json}
          onChange={(e) => setJson(e.target.value)}
          spellCheck={false}
        />
      )}
      {errors.length > 0 && (
        <div className="rounded-xl bg-coral/10 p-3 text-sm text-coral" data-testid="edit-errors">
          <p className="font-semibold">{t.invalid}</p>
          <ul className="list-disc pl-5">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex gap-2">
        <button type="button" className="btn btn-primary !py-2" onClick={() => void save()} data-testid="edit-save">
          {t.save}
        </button>
        <button type="button" className="btn btn-ghost !py-2" onClick={onCancel}>
          {t.cancel}
        </button>
      </div>
    </div>
  );
}

function EntryCard({
  entry,
  speak,
  onDecide,
}: {
  entry: DraftEntry;
  speak: (text: string) => void;
  onDecide: (decision: 'accepted' | 'rejected' | null, edited?: unknown) => Promise<string[] | null>;
}) {
  const [editing, setEditing] = useState(false);
  const c = entry.edited ?? entry.draft;
  const tone =
    entry.decision === 'accepted'
      ? 'border-primary/50'
      : entry.decision === 'rejected'
        ? 'border-coral/40 opacity-60'
        : 'border-transparent';
  return (
    <li className={`card flex flex-col gap-3 border-2 ${tone}`} data-testid={`draft-${c.id}`}>
      <div className="flex flex-wrap items-start gap-2">
        <div className="flex-1">
          <h3 className="text-lg font-semibold">{c.chunk}</h3>
          <p className="text-sm text-muted">
            {c.meaning_vi_chunk} · <code className="rounded bg-gray-100 px-1">{c.pattern}</code>
          </p>
        </div>
        {entry.edited && <span className="chip !bg-sun/15 !text-sun">{t.edited}</span>}
        {entry.decision && <span className="chip">{t.statusName[entry.decision]}</span>}
        <span className="chip !bg-sky/15 !text-sky-700">{c.level}</span>
      </div>
      <ul className="flex flex-col gap-1 text-sm">
        {c.examples.map((ex) => (
          <li key={ex.en}>
            <button
              type="button"
              className="mr-1"
              onClick={() => speak(ex.chunked ?? ex.en)}
              aria-label={vi.chunk.listen}
            >
              🔊
            </button>
            <Marked chunk={c} sentence={ex.en} /> <span className="text-muted">— {ex.vi}</span>
          </li>
        ))}
      </ul>
      <ul className="flex flex-col gap-1 text-sm">
        {c.variations.map((v) => (
          <li key={v.en}>
            <span className="chip mr-1">{v.label}</span>
            {v.en} <span className="text-muted">— {v.vi}</span>
          </li>
        ))}
      </ul>
      {(c.common_errors ?? []).map((er) => (
        <p key={er.wrong} className="text-sm">
          <span className="text-muted line-through">{er.wrong}</span> → <strong>{er.right}</strong>
          {er.note_vi && <span className="text-muted"> · {er.note_vi}</span>}
        </p>
      ))}
      {c.notes_vi && <p className="text-sm">💡 {c.notes_vi}</p>}
      {editing ? (
        <EditForm
          initial={c}
          onCancel={() => setEditing(false)}
          onSave={async (edited) => {
            const err = await onDecide('accepted', edited);
            if (!err) setEditing(false);
            return err;
          }}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          {entry.decision !== 'accepted' && (
            <button
              type="button"
              className="btn btn-primary !py-2"
              onClick={() => void onDecide('accepted')}
              data-testid="accept"
            >
              ✓ {t.accept}
            </button>
          )}
          <button type="button" className="btn btn-ghost !py-2" onClick={() => setEditing(true)} data-testid="edit">
            ✎ {t.edit}
          </button>
          {entry.decision !== 'rejected' && (
            <button
              type="button"
              className="btn btn-ghost !py-2"
              onClick={() => void onDecide('rejected')}
              data-testid="reject"
            >
              ✕ {t.reject}
            </button>
          )}
          {entry.decision && (
            <button type="button" className="btn btn-ghost ml-auto !py-2 text-sm" onClick={() => void onDecide(null)}>
              {t.undo}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/** Màn Duyệt dữ liệu (docs/08 GĐ 5) */
export function DraftReview() {
  const tts = useMemo(() => browserTts(), []);
  const [files, setFiles] = useState<DraftFile[] | null>(null);
  const [file, setFile] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('pending');
  const [voice, setVoice] = useState<VoiceSettings | null>(null);
  const [error, setError] = useState('');
  const abort = useRef<AbortController | null>(null);

  const load = useCallback(() => {
    draftService.list().then(
      (list) => {
        setFiles(list);
        setFile((cur) => cur ?? list[0]?.file ?? null);
      },
      (e: unknown) => setError(String(e)),
    );
  }, []);
  useEffect(() => {
    load();
    settingsRepo.get().then((s) => setVoice(s.voice));
    return () => tts.stop();
  }, [load, tts]);

  const speak = useCallback(
    (text: string) => {
      if (!voice) return;
      abort.current?.abort();
      const ac = new AbortController();
      abort.current = ac;
      void tts.speak(text, voice, ac.signal);
    },
    [voice, tts],
  );

  const current = files?.find((f) => f.file === file);
  const counts = useMemo(() => {
    const e = current?.entries ?? [];
    return {
      accepted: e.filter((x) => x.decision === 'accepted').length,
      rejected: e.filter((x) => x.decision === 'rejected').length,
      pending: e.filter((x) => !x.decision).length,
    };
  }, [current]);
  const shown = (current?.entries ?? []).filter((e) =>
    filter === 'all' ? true : filter === 'pending' ? !e.decision : e.decision === filter,
  );

  async function decide(id: string, decision: 'accepted' | 'rejected' | null, edited?: unknown) {
    if (!file) return null;
    try {
      await draftService.decide(file, id, decision, edited, new Date());
      load();
      return null;
    } catch (e) {
      return String(e instanceof Error ? e.message : e).split('\n');
    }
  }

  async function exportFile() {
    if (!file) return;
    const accepted = await draftService.exportAccepted(file);
    saveText(libraryFileName(file), `${JSON.stringify(accepted, null, 1)}\n`);
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5 px-6 py-8">
      <a href="#/library" className="text-sm text-muted hover:text-ink">
        {vi.chunk.back}
      </a>
      <h1 className="text-2xl font-bold">🧐 {t.title}</h1>
      <p className="text-muted">{t.intro}</p>
      {error && <p className="text-coral">{vi.labData.error(error)}</p>}
      {files && files.length === 0 && <p className="card">{t.noFiles}</p>}

      {current && (
        <section className="card flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm text-muted">
              {t.file}{' '}
              <select
                className="rounded-xl border border-line px-3 py-1.5 text-ink"
                value={file ?? ''}
                onChange={(e) => setFile(e.target.value)}
              >
                {files?.map((f) => (
                  <option key={f.file} value={f.file}>
                    {f.file} ({f.entries.length})
                  </option>
                ))}
              </select>
            </label>
            <span className="text-sm" data-testid="draft-progress">
              {t.progress(counts.accepted, counts.rejected, counts.pending)}
            </span>
            <button
              type="button"
              className="btn btn-ghost ml-auto !py-2"
              disabled={counts.accepted === 0}
              onClick={() => void exportFile()}
            >
              ⬇ {t.exportBtn}
            </button>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full bg-primary"
              style={{ width: `${((counts.accepted + counts.rejected) / Math.max(1, current.entries.length)) * 100}%` }}
            />
          </div>
          <p className="text-xs text-muted">{t.exportHint(libraryFileName(current.file))}</p>
          <div className="flex flex-wrap gap-1">
            {(['pending', 'accepted', 'rejected', 'all'] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={`rounded-full px-3 py-1 text-sm ${filter === k ? 'bg-primary text-white' : 'bg-gray-100'}`}
                onClick={() => setFilter(k)}
              >
                {t.filter[k]}
              </button>
            ))}
          </div>
        </section>
      )}

      {current && shown.length === 0 && <p className="card text-center text-muted">{t.empty}</p>}
      <ul className="flex flex-col gap-4">
        {shown.map((e) => (
          <EntryCard
            key={e.draft.id}
            entry={e}
            speak={speak}
            onDecide={(decision, edited) => decide(e.draft.id, decision, edited)}
          />
        ))}
      </ul>
    </div>
  );
}
