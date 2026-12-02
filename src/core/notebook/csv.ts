// Nhập CSV từ app khác (docs/08 GĐ 7): cột chunk, meaning_vi, sentence. Hàm thuần.

export interface CsvRow {
  chunk: string;
  meaningVi: string;
  sentence: string;
}

/** Tách CSV theo RFC 4180: hỗ trợ ngoặc kép, dấu phẩy và xuống dòng trong ngoặc, "" là một dấu ". Nhận cả ; và tab. */
export function parseCsvRecords(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const firstLine = src.split(/\r?\n/, 1)[0] ?? '';
  const count = (ch: string) => firstLine.split(ch).length;
  const sep = count('\t') > count(',') ? '\t' : count(';') > count(',') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

const HEAD: Record<string, keyof CsvRow> = {
  chunk: 'chunk',
  phrase: 'chunk',
  cum: 'chunk',
  cụm: 'chunk',
  word: 'chunk',
  front: 'chunk',
  meaning_vi: 'meaningVi',
  meaning: 'meaningVi',
  nghia: 'meaningVi',
  nghĩa: 'meaningVi',
  back: 'meaningVi',
  sentence: 'sentence',
  example: 'sentence',
  cau: 'sentence',
  câu: 'sentence',
};

export interface CsvParse {
  rows: CsvRow[];
  errors: { line: number; message: string }[];
}

/** Có dòng tiêu đề thì theo tên cột; không có thì theo thứ tự chunk, meaning_vi, sentence */
export function parseNotebookCsv(text: string): CsvParse {
  const records = parseCsvRecords(text);
  const errors: CsvParse['errors'] = [];
  if (records.length === 0) return { rows: [], errors };
  const head = (records[0] ?? []).map((h) => HEAD[h.trim().toLowerCase()]);
  const hasHeader = head.includes('chunk');
  const cols: (keyof CsvRow | undefined)[] = hasHeader ? head : ['chunk', 'meaningVi', 'sentence'];
  const rows: CsvRow[] = [];
  const seen = new Set<string>();
  records.slice(hasHeader ? 1 : 0).forEach((r, i) => {
    const line = i + (hasHeader ? 2 : 1);
    const row: CsvRow = { chunk: '', meaningVi: '', sentence: '' };
    cols.forEach((c, j) => {
      if (c) row[c] = (r[j] ?? '').trim().replace(/\s+/g, ' ');
    });
    if (!row.chunk) {
      errors.push({ line, message: 'thiếu cụm' });
      return;
    }
    if (row.chunk.length > 80) {
      errors.push({ line, message: 'cụm dài quá 80 ký tự' });
      return;
    }
    const key = row.chunk.toLowerCase();
    if (seen.has(key)) {
      errors.push({ line, message: `trùng "${row.chunk}" trong file` });
      return;
    }
    seen.add(key);
    rows.push(row);
  });
  return { rows, errors };
}
