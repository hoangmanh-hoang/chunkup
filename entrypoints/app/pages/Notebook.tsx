import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type Suggestion, type SuggestSource, suggestChunks } from '../../../src/core/chunks/suggest';
import { type CsvParse, parseNotebookCsv } from '../../../src/core/notebook/csv';
import {
  filterNotebook,
  type NotebookItem,
  type NotebookQuery,
  type NoteSourceKind,
  normalizeTags,
} from '../../../src/core/notebook/filter';
import type { Level } from '../../../src/core/types';
import { DuplicateNoteError } from '../../../src/data/notebook';
import { notebookService } from '../../../src/data/sessionService';
import { isEnglish } from '../../../src/ui/lang';
import { vi } from '../../../src/ui/strings.vi';
import { Select } from './Library';

const t = vi.notebook;
const LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
const SOURCES: NoteSourceKind[] = ['manual', 'web', 'library'];
const inputCls = 'rounded-xl border-2 border-line px-3 py-2 text-base focus:border-primary focus:outline-none';
const errText = (e: unknown) =>
  e instanceof DuplicateNoteError
    ? t.duplicate(e.existing.chunk)
    : vi.labData.error(e instanceof Error ? e.message : String(e));

/** #/notebook — danh sách sổ tay + lọc, sửa, gắn nhãn, xoá mềm; nhập CSV */
export function Notebook() {
  const [items, setItems] = useState<NotebookItem[] | null>(null);
  const [q, setQ] = useState<NotebookQuery>({});
  const [msg, setMsg] = useState('');
  const [undoId, setUndoId] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);

  const load = useCallback(() => {
    notebookService.items().then(setItems, (e: unknown) => setMsg(errText(e)));
  }, []);
  useEffect(load, [load]);

  const shown = useMemo(() => (items ? filterNotebook(items, q) : []), [items, q]);
  const allTags = useMemo(() => [...new Set((items ?? []).flatMap((i) => i.note.tags))].sort(), [items]);
  const allTopics = useMemo(() => [...new Set((items ?? []).flatMap((i) => i.topics))].sort(), [items]);

  async function remove(it: NotebookItem) {
    await notebookService.remove(it.note.id, new Date());
    setMsg(t.removed(it.note.chunk));
    setUndoId(it.note.id);
    load();
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 px-6 py-8" data-testid="notebook">
      <a href="#/" className="text-sm text-muted hover:text-ink">
        {vi.labData.back}
      </a>
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-bold">📒 {t.title}</h1>
        <a href="#/notebook/add" className="btn btn-primary ml-auto" data-testid="nb-add">
          ＋ {t.add}
        </a>
      </div>
      <p className="text-muted">{t.intro}</p>

      <section className="card flex flex-col gap-3">
        <input
          className={inputCls}
          placeholder={t.search}
          value={q.q ?? ''}
          onChange={(e) => setQ({ ...q, q: e.target.value })}
          data-testid="nb-search"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Select
            label={vi.library.level}
            value={q.level}
            options={LEVELS}
            onChange={(level) => setQ({ ...q, level })}
          />
          <Select
            label={vi.library.topic}
            value={q.topic}
            options={allTopics}
            names={vi.topic}
            onChange={(topic) => setQ({ ...q, topic })}
          />
          <Select
            label={t.source}
            value={q.source}
            options={SOURCES}
            names={t.sourceName}
            onChange={(source) => setQ({ ...q, source })}
          />
          <Select label={t.tag} value={q.tag} options={allTags} onChange={(tag) => setQ({ ...q, tag })} />
        </div>
      </section>

      {msg && (
        <p className="flex items-center gap-3 text-sm" role="status" data-testid="nb-status">
          {msg}
          {undoId && (
            <button
              type="button"
              className="underline"
              onClick={async () => {
                await notebookService.restore(undoId, new Date());
                setUndoId(null);
                setMsg('');
                load();
              }}
            >
              {t.undo}
            </button>
          )}
        </p>
      )}

      {items && (
        <p className="text-sm text-muted" data-testid="nb-count">
          {t.count(shown.length, items.length)}
        </p>
      )}
      {items && shown.length === 0 && (
        <p className="card text-center text-muted">{items.length ? t.noMatch : t.empty}</p>
      )}

      <ul className="flex flex-col gap-3" data-testid="nb-list">
        {shown.map((it) =>
          editing === it.note.id ? (
            <EditRow
              key={it.note.id}
              item={it}
              onDone={(m) => {
                setEditing(null);
                if (m) setMsg(m);
                load();
              }}
            />
          ) : (
            <li key={it.note.id} className="card flex flex-col gap-1 !p-4" data-testid={`nb-item-${it.note.chunk}`}>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-lg font-semibold">{it.note.chunk}</span>
                {shownMeaning(it) && <span className="text-muted">— {shownMeaning(it)}</span>}
                <span className="ml-auto flex gap-2">
                  <button
                    type="button"
                    className="btn btn-ghost !px-3 !py-1 text-sm"
                    onClick={() => setEditing(it.note.id)}
                  >
                    {t.edit}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost !px-3 !py-1 text-sm !text-coral"
                    onClick={() => void remove(it)}
                    data-testid="nb-remove"
                  >
                    {t.remove}
                  </button>
                </span>
              </div>
              {it.note.examples[0] && <p className="text-sm italic text-muted">“{it.note.examples[0].en}”</p>}
              <div className="flex flex-wrap gap-2 text-xs text-muted">
                <span className="chip">{t.sourceName[it.source]}</span>
                {/^https?:/.test(it.note.source?.url ?? '') && (
                  <a
                    className="chip max-w-64 truncate text-sky underline"
                    href={it.note.source?.url}
                    target="_blank"
                    rel="noreferrer"
                    title={it.note.source?.url}
                    data-testid="nb-source-link"
                  >
                    🔗 {it.note.source?.title || it.note.source?.url}
                  </a>
                )}
                {it.note.source?.url.startsWith('pdf:') && (
                  <span className="chip max-w-64 truncate" title={it.note.source.title} data-testid="nb-source-pdf">
                    📄 {it.note.source.title}
                  </span>
                )}
                {it.level && <span className="chip">{it.level}</span>}
                {it.note.tags.map((tg) => (
                  <span key={tg} className="chip !bg-violet-50 !text-grape">
                    #{tg}
                  </span>
                ))}
                {it.dueAt && <span className="ml-auto">{t.due(new Date(it.dueAt).toLocaleDateString('vi-VN'))}</span>}
              </div>
            </li>
          ),
        )}
      </ul>

      <CsvImport onDone={load} />
    </div>
  );
}

/** Nghĩa hiển thị: chế độ English không bao giờ lộ nghĩa tiếng Việt */
function shownMeaning(it: NotebookItem): string {
  return isEnglish() ? it.note.meaningEn || it.libMeaningEn || '' : it.note.meaningVi;
}
/** Ô "nghĩa" ghi vào trường đúng ngôn ngữ đang dùng */
const meaningPatch = (m: string) => (isEnglish() ? { meaningEn: m.trim() } : { meaningVi: m });

function EditRow({ item, onDone }: { item: NotebookItem; onDone: (msg?: string) => void }) {
  const [chunk, setChunk] = useState(item.note.chunk);
  const [meaning, setMeaning] = useState(isEnglish() ? (item.note.meaningEn ?? '') : item.note.meaningVi);
  const [tags, setTags] = useState(item.note.tags.join(', '));
  const [err, setErr] = useState('');
  async function save() {
    try {
      await notebookService.update(
        item.note.id,
        { chunk, ...meaningPatch(meaning), tags: normalizeTags(tags) },
        new Date(),
      );
      onDone();
    } catch (e) {
      setErr(errText(e));
    }
  }
  return (
    <li className="card flex flex-col gap-2 !p-4" data-testid="nb-edit">
      <input className={inputCls} value={chunk} onChange={(e) => setChunk(e.target.value)} aria-label={t.chunk} />
      <input className={inputCls} value={meaning} onChange={(e) => setMeaning(e.target.value)} aria-label={t.meaning} />
      <input
        className={inputCls}
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        aria-label={t.tags}
        placeholder={t.tags}
      />
      {err && <p className="text-sm text-coral">{err}</p>}
      <div className="flex gap-2">
        <button type="button" className="btn btn-primary" onClick={() => void save()} data-testid="nb-edit-save">
          {t.save2}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => onDone()}>
          {t.cancel}
        </button>
      </div>
    </li>
  );
}

function CsvImport({ onDone }: { onDone: () => void }) {
  const [parsed, setParsed] = useState<CsvParse | null>(null);
  const [msg, setMsg] = useState('');
  const input = useRef<HTMLInputElement>(null);
  return (
    <section className="card flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{t.csvTitle}</h2>
      <p className="text-sm text-muted">{t.csvHint}</p>
      <input
        ref={input}
        type="file"
        accept=".csv,.tsv,.txt,text/csv"
        hidden
        data-testid="csv-file"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          const p = parseNotebookCsv(await f.text());
          setParsed(p);
          setMsg(t.csvPreview(p.rows.length, p.errors.length));
        }}
      />
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-ghost" onClick={() => input.current?.click()}>
          {t.csvPick}
        </button>
        {parsed && parsed.rows.length > 0 && (
          <button
            type="button"
            className="btn btn-primary"
            data-testid="csv-import"
            onClick={async () => {
              try {
                const r = await notebookService.importRows(parsed.rows, ['csv'], new Date());
                setMsg(t.csvDone(r.added, r.skipped.length));
                setParsed(null);
                onDone();
              } catch (e) {
                setMsg(errText(e));
              }
            }}
          >
            {t.csvImport(parsed.rows.length)}
          </button>
        )}
      </div>
      {msg && (
        <p className="text-sm" data-testid="csv-status">
          {msg}
        </p>
      )}
      {parsed && parsed.errors.length > 0 && (
        <ul className="list-disc pl-6 text-sm text-coral">
          {parsed.errors.slice(0, 20).map((e) => (
            <li key={e.line}>{t.line(e.line, e.message)}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** #/notebook/add — dán câu → bôi cụm → chọn gợi ý → sửa → lưu */
export function NotebookAdd() {
  const [sentence, setSentence] = useState('');
  const [sugs, setSugs] = useState<Suggestion[]>([]);
  const [chunk, setChunk] = useState('');
  const [libraryId, setLibraryId] = useState<string | undefined>();
  const [meaning, setMeaning] = useState('');
  const [tags, setTags] = useState('');
  const [msg, setMsg] = useState('');
  const sources = useRef<SuggestSource[]>([]);
  useEffect(() => {
    notebookService.suggestSources().then((s) => {
      sources.current = s;
    });
  }, []);

  function onSelect(e: React.SyntheticEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget;
    if (el.selectionStart === el.selectionEnd) return;
    const out = suggestChunks(el.value, el.selectionStart, el.selectionEnd, sources.current);
    setSugs(out);
    if (out[0]) pick(out[0]);
  }
  function pick(s: Suggestion) {
    setChunk(s.chunk);
    setLibraryId(s.libraryId);
  }
  async function save() {
    try {
      const note = await notebookService.add(
        { chunk, meaningVi: '', ...meaningPatch(meaning), sentence, libraryId, tags: normalizeTags(tags) },
        new Date(),
      );
      setMsg(t.saved(note.chunk));
      setChunk('');
      setMeaning('');
      setSugs([]);
      setLibraryId(undefined);
    } catch (e) {
      setMsg(errText(e));
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-6 py-8" data-testid="notebook-add">
      <a href="#/notebook" className="text-sm text-muted hover:text-ink">
        ← {t.nav}
      </a>
      <h1 className="text-2xl font-bold">＋ {t.addTitle}</h1>
      <section className="card flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          {t.sentence}
          <textarea
            className={`${inputCls} min-h-24`}
            value={sentence}
            onChange={(e) => setSentence(e.target.value)}
            onSelect={onSelect}
            data-testid="nb-sentence"
          />
        </label>
        <p className="text-xs text-muted">{t.sentenceHint}</p>
        {sugs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" data-testid="nb-suggestions">
            <span className="text-sm">{t.suggestions}:</span>
            {sugs.map((s) => (
              <button
                key={s.chunk}
                type="button"
                aria-pressed={chunk === s.chunk}
                className={`rounded-full px-3 py-1 text-sm ${chunk === s.chunk ? 'bg-primary text-white' : 'bg-gray-100'}`}
                onClick={() => pick(s)}
              >
                {s.chunk}
                {s.libraryId && <span className="ml-1 text-xs opacity-75">· {t.fromLibrary}</span>}
              </button>
            ))}
          </div>
        )}
        <label className="flex flex-col gap-1 text-sm">
          {t.chunk}
          <input
            className={inputCls}
            value={chunk}
            onChange={(e) => {
              setChunk(e.target.value);
              setLibraryId(undefined);
            }}
            data-testid="nb-chunk"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t.meaning}
          <input
            className={inputCls}
            value={meaning}
            onChange={(e) => setMeaning(e.target.value)}
            data-testid="nb-meaning"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t.tags}
          <input className={inputCls} value={tags} onChange={(e) => setTags(e.target.value)} />
        </label>
        <div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!chunk.trim() || (!meaning.trim() && !libraryId)}
            onClick={() => void save()}
            data-testid="nb-save"
          >
            {t.save}
          </button>
        </div>
        {msg && (
          <p className="text-sm" role="status" data-testid="nb-add-status">
            {msg}
          </p>
        )}
      </section>
    </div>
  );
}
