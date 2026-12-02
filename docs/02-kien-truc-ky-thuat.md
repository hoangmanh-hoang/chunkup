# 02 — Kiến trúc kỹ thuật

## 1. Quyết định nền tảng: "Extension là trung tâm"
Toàn bộ app (thư viện, sổ tay, ôn tập, thống kê) chạy **bên trong một extension Edge/Chrome (Manifest V3)**:
- **Trang app đầy đủ** mở trong tab: `chrome-extension://<id>/app.html`
- **Side panel:** ôn nhanh, nhại theo, thêm nhanh vào sổ tay
- **Content script:** bôi đen để hiện bong bóng tra từ trên mọi trang
- **Background (service worker):** nhận lệnh lưu, đếm thẻ đến hạn, cập nhật badge, gửi thông báo giờ vàng

| Tiêu chí | Extension là trung tâm ✅ | Web app (PWA) + extension + server |
|---|---|---|
| Dữ liệu | 1 kho duy nhất (IndexedDB của extension) | 2 kho, phải đồng bộ |
| Độ phức tạp | thấp: không server, không đăng nhập | cao |
| Offline | có (trừ dịch và giọng online) | có, nhưng phức tạp hơn |
| Giọng đọc | Edge có sẵn giọng Natural chất lượng cao | như nhau |
| Điện thoại | ❌ chưa có (nâng cấp ở GĐ 11) | ✅ |

→ Bản đầu ưu tiên đơn giản và đủ dùng trên laptop. Logic thuần được tách vào `src/core/` để sau này dựng PWA cho điện thoại có thể dùng lại.

## 2. Công nghệ
| Lớp | Chọn | Ghi chú |
|---|---|---|
| Khung extension | **WXT 0.21** | dựa trên Vite, entrypoint theo thư mục, tự sinh manifest, có HMR |
| UI | React 19 + TypeScript 7 (strict) + Tailwind CSS 4 | lint/format bằng Biome |
| Hiệu ứng | motion (Framer Motion), canvas-confetti | |
| Lưu trữ | Dexie.js (IndexedDB) | chạy được cả trong service worker |
| Lập lịch | **ts-fsrs ≥ 6**, `DefaultScheduler({ version: 'FSRS-6' })` | ts-fsrs 6 khai báo Node ≥ 24 nhưng đã chạy tốt trên Node 22.14 (chỉ cảnh báo); `fsrs()` cũ đã deprecated |
| Kiểm tra dữ liệu | zod (lúc chạy) + JSON Schema (dữ liệu thư viện) | |
| Ngôn ngữ học | luật dạng từ tự viết (`src/core/chunks/match.ts`) + `Intl.Segmenter` (tách câu) | compromise (~266 KB) để dành xem lại ở GĐ 8 nếu cần từ loại |
| Giọng đọc | Web Speech API (giọng Natural của Edge) | doc 06 |
| Ghi âm / nhận dạng | MediaRecorder + webkitSpeechRecognition | doc 06 |
| Test | Vitest + fake-indexeddb; Playwright (tuỳ chọn) | |
| Script dữ liệu | Python 3 (`tools/`) | máy có Python 3.13 |

## 3. Cấu trúc thư mục (mục tiêu)
```
ChunkUp/
├─ CLAUDE.md · README.md · TIEN-DO.md
├─ docs/                       tài liệu thiết kế 01–08
├─ data/
│  ├─ schema/chunk.schema.json
│  ├─ seed/starter-sample.json        17 cụm mẫu chuẩn
│  ├─ sources/                         danh sách từ gốc (NGSL...) + ghi nguồn
│  └─ library/                         thư viện chính thức (đã duyệt)
│     └─ drafts/                       lô mới sinh, chờ duyệt
├─ tools/
│  ├─ voice-lab.html                   chọn giọng đọc
│  ├─ validate_library.py              kiểm tra dữ liệu cụm
│  └─ mo-phong-tai.mjs                 mô phỏng tải ôn tập
├─ lenh-claude/        3 lệnh tắt cho Claude Code (bản gốc; chép vào .claude/commands/)
├─ src/
│  ├─ core/            LOGIC THUẦN: không API trình duyệt, không tự đọc đồng hồ
│  │  ├─ types.ts               kiểu dữ liệu dùng chung
│  │  ├─ scheduler/             bọc ts-fsrs, thang kỹ năng, cấp độ, cụm cứng đầu
│  │  ├─ queue/                 xây phiên học hằng ngày + bộ điều tiết tải
│  │  ├─ grading/               chuẩn hoá & chấm đáp án, so khớp lemma
│  │  ├─ chunks/                khớp cụm trong câu (mini-ngôn ngữ match)
│  │  └─ text/                  tách câu, chia cụm để đọc
│  ├─ data/            Dexie DB, migration, repositories, xuất/nhập
│  ├─ services/        tts, asr, recorder, translator/*, dictionary, sounds, ai (tuỳ chọn)
│  └─ ui/              component React dùng chung, strings.vi.ts, theme
├─ entrypoints/        (WXT)
│  ├─ background.ts
│  ├─ content/                 bong bóng tra từ (Shadow DOM)
│  ├─ sidepanel/               ôn nhanh, nhại theo
│  ├─ popup/                   số thẻ đến hạn, nút mở nhanh
│  ├─ app/                     app đầy đủ: Hôm nay · Thư viện · Sổ tay · Ôn tập · Thống kê · Cài đặt · Lab
│  └─ mic-setup/               trang xin quyền micro một lần
├─ public/             icon, font Be Vietnam Pro
└─ tests/
```

## 4. Mô hình dữ liệu (TypeScript)
> Bản chuẩn nằm ở `src/core/types.ts`, kiểm tra lúc chạy ở `src/core/schemas.ts` (zod). Đoạn dưới là bản tóm tắt. Ba điểm đã chốt 2026-12-02:
> - **Ngày:** `CardRow` có `createdAt`, `updatedAt`, `deletedAt?`. `ReviewLogRow` chỉ có `createdAt` (ngoại lệ của quy ước chung, vì log chỉ thêm, không sửa/xoá).
> - **Chuỗi thời điểm** luôn là ISO UTC đủ mili giây (`…T08:00:00.000Z`) để IndexedDB sắp thứ tự đúng.
> - **Ngày bên trong `mem` và `revlog` là `Date`:** ts-fsrs 6 từ chối ngày dạng chuỗi. Dữ liệu đọc từ JSON phải qua zod để đổi lại thành `Date`.

```ts
// 3 kỹ năng = 4 tầng (doc 01 mục 2, doc 03 mục 2)
export type Facet = 'recognize' | 'cloze' | 'produce';
export type ChunkType = 'pattern' | 'collocation' | 'phrasal' | 'fixed' | 'frame';

export interface Example { en: string; vi: string; chunked?: string; origin?: 'library' | 'web' | 'user' }

/** Nội dung tĩnh của thư viện (data/library) — đúng schema data/schema/chunk.schema.json */
export interface LibraryChunk {
  id: string; type: ChunkType; pack: 'A' | 'B' | 'C';
  headword: string; pos: string; ipa?: string; meaning_vi: string;   // tầng 1
  chunk: string; pattern: string; meaning_vi_chunk: string;          // tầng 2–3
  examples: Example[];                                               // tầng 4
  variations: { label: string; en: string; vi: string }[];
  contrast?: { chunk: string; meaning_vi: string; example: Example; note_vi?: string }[];
  common_errors?: { wrong: string; right: string; note_vi?: string }[];
  notes_vi?: string; match: string[];
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1'; topics: string[]; freq_rank?: number; reviewed: boolean;
}

/** Một "mục học" của người dùng — từ thư viện hoặc từ sổ tay */
export interface Note {
  id: string;                         // UUID
  origin: 'library' | 'notebook';
  libraryId?: string;
  chunk: string; pattern?: string; meaningVi: string;
  examples: Example[];                // gồm câu gốc từ web + câu tự viết
  source?: { url: string; title: string; sentence: string };
  tags: string[];
  status: 'new' | 'learning' | 'mastered' | 'suspended';
  leech: boolean;
  createdAt: string; updatedAt: string; deletedAt?: string;
}

/** Một kỹ năng của một note, mang trạng thái FSRS */
export interface CardRow {
  id: string;                         // = cardId của ts-fsrs
  noteId: string; facet: Facet;
  mem: FsrsCard;                      // card của ts-fsrs v6: stability, difficulty, state, scheduleStatus,
                                      // dueAt, lastReviewAt, reps, lapses, scheduledDays, learningStep
  dueAt: string;                      // chép ra ngoài để đánh index
  retired: boolean;                   // nghỉ vì đã có kỹ năng cao hơn hoặc đã "nhớ như in"
  lastExampleIdx?: number;
  createdAt: string; updatedAt: string; deletedAt?: string;
}

/** Nhật ký ôn: CHỈ THÊM, không sửa/xoá */
export interface ReviewLogRow {
  id: string; cardId: string; noteId: string; facet: Facet;
  reviewedAt: string;
  rating: 1 | 2 | 3 | 4;              // Again · Hard · Good · Easy
  auto: boolean;                      // app tự chấm (true) hay người dùng sửa điểm (false)
  durationMs: number; hints: number;
  answer?: string; correct?: boolean; exampleIdx?: number;
  revlog: FsrsRevlog;                 // revlog gốc của ts-fsrs (dùng để tối ưu tham số sau này)
  createdAt: string;                  // log chỉ thêm nên không có updatedAt/deletedAt
}

export interface Settings {
  model: 'FSRS-6' | 'FSRS-7';                                   // mặc định FSRS-6 (doc 03 mục 1.5)
  retention: Record<Facet, number>;                             // { recognize: .85, cloze: .85, produce: .90 }
  dailyBudgetMin: number;                                       // 30
  newCap: number;                                               // 10
  dayStartsAtHour: number;                                      // 4
  goldenHours: string[];                                        // tối đa 2: ['19:30' nhắc chính, '21:30' nhắc cứu]
  retireOnMastery: boolean;                                     // true: "nhớ như in thì thôi"
  recheckBelowR: number | null;                                 // 0.80
  voice: { name: string; mode: 'slow' | 'linked' };             // docs/06 mục 1
  sounds: { enabled: boolean; volume: number };
  translator: 'azure' | 'libraryOnly' | 'ai';
}
```

## 5. Bảng IndexedDB (Dexie)
```ts
db.version(1).stores({
  library:    'id, level, pack, *topics, headword',
  notes:      'id, status, origin, libraryId, updatedAt, *tags',
  cards:      'id, noteId, facet, dueAt, [noteId+facet]',   // không index retired: IndexedDB không index boolean
  reviewLogs: 'id, cardId, noteId, reviewedAt',
  cache:      'key, kind, createdAt',          // kết quả tra từ/dịch
  settings:   'key',
});
```
Đổi schema thì tăng version, viết hàm `upgrade` và test migration bằng dữ liệu mẫu.

## 6. Giao tiếp giữa các phần (message có kiểu)
| Từ → Đến | Loại | Gửi | Nhận |
|---|---|---|---|
| content → background | `LOOKUP` | text, contextSentence, url | LookupResult (IPA, nghĩa, cụm gợi ý, đã lưu chưa) |
| content → background | `SAVE_NOTE` | chunk, meaningVi, contextSentence, source | noteId |
| content/app → background | `OPEN_SHADOWING` | sentence, chunk | (mở side panel) |
| popup → background | `GET_TODAY` | — | due, newToday, streak |
| background → các trang | `DB_CHANGED` | bảng, id | (UI tự làm mới) |

Dùng `@webext-core/messaging` hoặc một lớp bọc tự viết **có kiểu**, không truyền chuỗi tự do.

## 7. Sẵn sàng đồng bộ về sau (chưa làm ngay)
- Mọi bản ghi có UUID và `updatedAt`; xoá là xoá mềm.
- `ReviewLog` chỉ thêm. Khi đồng bộ nhiều máy chỉ cần **gộp log**, sắp theo thời gian rồi **chạy lại FSRS** để ra trạng thái thẻ, nên không có xung đột.
- `exportAll()` / `importAll()` (JSON) có ngay từ GĐ 2, dùng cho cả test lẫn sao lưu.

## 8. Quyền extension (tối thiểu)
`storage`, `unlimitedStorage`, `sidePanel`, `contextMenus`, `alarms`, `notifications`, `downloads` (sao lưu). Content script chạy trên `<all_urls>` (cần để tra từ trên mọi trang). `host_permissions` chỉ cấp cho API dịch/từ điển đã chọn.

## 9. Bảo mật & riêng tư
- Dữ liệu học chỉ nằm trên máy.
- API key (Azure Translator, Claude API nếu dùng) lưu ở `chrome.storage.local`. Không ghi vào mã nguồn, không commit.
- Không gửi đi đâu ngoài đoạn văn bản bạn chủ động tra.
