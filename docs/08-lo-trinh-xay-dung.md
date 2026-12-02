# 08 — Lộ trình xây dựng (làm cùng Claude Code)

**Cách dùng:** mở terminal tại `D:\ChunkUp`, chạy `claude`, rồi gõ `/buoc-tiep`. Nếu chưa chép lệnh tắt (GĐ 0), gõ `Làm theo lenh-claude/buoc-tiep.md`. Claude Code sẽ tìm ô ☐ đầu tiên chưa tick, nêu kế hoạch, làm, test trên mẫu nhỏ, cho bạn xem kết quả, rồi tick ☑ và ghi nhật ký vào `TIEN-DO.md`.

Mỗi giai đoạn gồm: **Mục tiêu · Việc · Prompt gợi ý · Kiểm tra (mẫu nhỏ + nhìn bằng mắt) · Xong khi**.
Ước lượng: 1 "buổi" ≈ 2–3 giờ làm cùng Claude Code. Toàn bộ GĐ 1–10 mất khoảng 14–16 buổi.

```
GĐ0 Chuẩn bị ─▶ GĐ1 Khung ─▶ GĐ2 Dữ liệu ─▶ GĐ3 Thuật toán ─▶ GĐ4 Màn ôn tập ─▶ GĐ5 Thư viện
                                                                                   │
                                     ★ MỐC A: bắt đầu học thật mỗi ngày ◀───────────┘
GĐ6 Sao lưu ─▶ GĐ7 Sổ tay ─▶ GĐ8 Extension tra từ ─▶ GĐ9 Nhại theo ─▶ ★ MỐC B: đủ 2 chức năng
GĐ10 Giờ vàng & động lực ─▶ GĐ11 Nâng cao (tuỳ chọn)
Song song từ GĐ0: sinh dữ liệu thư viện bằng /sinh-cum (300 cụm đầu tiên)
```

---

## GĐ 0 — Chuẩn bị (~15 phút)
- [x] Node.js: máy có **22.14**, đã build và test được. ts-fsrs 6 khuyên dùng Node 24, nên `npm install` có hiện cảnh báo `EBADENGINE`, nhưng không ảnh hưởng. Nâng lên Node 24 LTS lúc nào tiện.
- [x] Trình quản lý gói: dùng **npm** (có sẵn cùng Node), không cần cài pnpm.
- [x] `pip install --user jsonschema` → `npm run validate:data` báo **17 đạt · 0 lỗi** (đã chạy trên Windows)
- [ ] (Không bắt buộc) Giọng đọc: chọn sau trong app (Cài đặt › Giọng đọc, có từ GĐ 4). Trong lúc chờ, app tự chọn giọng "Natural" tiếng Anh. `tools/voice-lab.html` vẫn dùng được nếu muốn nghe thử sớm.
- [x] Git (máy có 2.48): tại `D:\ChunkUp` chạy `git init`, rồi commit đầu tiên `chore: khung ChunkUp GĐ 0–1`
- [ ] Chép lệnh tắt: `New-Item -ItemType Directory -Force .claude\commands | Out-Null; Copy-Item lenh-claude\*.md .claude\commands\` (PowerShell tại `D:\ChunkUp`)
- [ ] Bật **Developer mode** ở `edge://extensions`
- [ ] (Tuỳ chọn) Tạo Azure Translator gói **F0** (miễn phí 2 triệu ký tự/tháng), lưu key riêng, **không** dán vào repo

**Xong khi:** Node + npm chạy được và bộ kiểm tra dữ liệu xanh (✔ đã đạt). Các ô còn lại bạn làm khi tiện.

---

## GĐ 1 — Khung dự án (1 buổi) ✔ xong 2026-12-02
**Mục tiêu:** extension rỗng chạy được trên Edge, đủ 6 entrypoint.
- [x] Khởi tạo WXT 0.21 + React 19 + TypeScript 7 (strict) **ngay trong thư mục này**, giữ nguyên `docs/ data/ tools/ lenh-claude/ .claude/`
- [x] Entrypoint: `background` (PING/PONG, menu chuột phải), `content` (chỉ log text bôi đen), `sidepanel`, `popup`, `app` (trang chào + 17 cụm mẫu), `mic-setup` (xin quyền + thanh mức âm)
- [x] Tailwind v4 + design tokens (doc 07) + font Be Vietnam Pro (gói @fontsource, không gọi CDN)
- [x] Cố định ID: `manifest.key` trong `wxt.config.ts`, khoá bí mật ở `.keys/` (gitignore). ID = `ikpcgkhjmkpfhakbdhpmcbnohckobdnp`
- [x] Script: `dev`, `build`, `typecheck`, `lint` (Biome), `test` (Vitest, 56 test), `validate:data`, `sim`
- [x] Cài `ts-fsrs` 6.0.1, `npm run sim` in ra bảng so sánh 2 cấu hình (đã chạy trên Windows, Node 22.14)
- [ ] **Bạn làm:** nạp `D:\ChunkUp\.output\edge-mv3` vào Edge (Developer mode → "Load unpacked"), rồi kiểm tra như dưới

**Đã kiểm tra (2026-12-02):** trên Windows `typecheck · lint · test (56/56) · build · validate:data` đều xanh. Trong Chrome headless: 4 trang hiển thị đúng, popup ↔ nền trả lời PING → PONG, ID khớp.
**Bài học:** Chrome/Edge tự chèn CSS `body { font-family: Inter…; font-size: 75% }` vào trang extension. Đã sửa bằng luật `html body` nằm ngoài `@layer` trong `src/ui/styles.css`.

**Prompt gợi ý:**
> Đọc CLAUDE.md và docs/02. Khởi tạo dự án WXT + React + TS trong thư mục hiện tại theo cấu trúc ở docs/02 mục 3, không đụng vào docs/, data/, tools/, lenh-claude/, .claude/. Tạo 6 entrypoint như GĐ 1 trong docs/08. Thêm Tailwind với token ở docs/07. Cố định ID bằng manifest.key. Sau đó hướng dẫn tôi nạp extension vào Edge từng bước.

**Kiểm tra:** nạp `.output/edge-mv3` vào Edge; mở được popup, side panel, trang app; bôi đen một chữ trên Wikipedia thì console (F12) có dòng `[ChunkUp] bôi đen: …`; nạp lại extension thì ID không đổi.
**Xong khi:** 6 entrypoint chạy; `npm run typecheck && npm test && npm run lint` xanh.

---

## GĐ 2 — Lõi dữ liệu (1 buổi) ✔ xong 2026-12-02
**Mục tiêu:** lưu và đọc được thư viện, note, thẻ, log; xuất/nhập JSON.
- [x] `src/core/types.ts` theo docs/02 mục 4 + zod schema tương ứng (`src/core/schemas.ts`, zod 4.6.7)
- [x] Dexie DB v1 (docs/02 mục 5) + repositories (`libraryRepo`, `notesRepo`, `cardsRepo`, `logsRepo`, `settingsRepo`)
- [x] Nạp `data/seed/starter-sample.json` vào bảng `library` (theo số phiên bản dữ liệu)
- [x] `exportAll()` / `importAll()` (JSON); xoá mềm. `importAll` hiện chỉ nhận máy chưa có dữ liệu học; Gộp/Thay thế làm ở GĐ 6
- [x] Trang `app#/lab/data`: bảng đếm bản ghi từng bảng + nút "Xuất JSON"

**Kiểm tra:** (fake-indexeddb) nạp 17 cụm thì đếm ra 17; xuất rồi nhập lại thì dữ liệu giống hệt; xoá mềm thì danh sách ẩn mục đó nhưng DB vẫn còn.
**Xong khi:** test xanh; trang lab hiển thị đúng số lượng.

**Đã kiểm tra (2026-12-02):** 146 test xanh. Trong Edge 158 (profile tạm): trang `#/lab/data` hiện library = 17, nút Xuất JSON tải được file 28 KB và file đó nhập lại được. Ảnh: `docs/anh/gd2-lab-data.png`.

---

## GĐ 3 — Thuật toán ôn tập (2 buổi) ✔ xong 2026-12-02 (chủ dự án đã duyệt biểu đồ)
**Mục tiêu:** cài toàn bộ docs/03, có test và trang Lab để nhìn bằng mắt.
- [x] `src/core/scheduler/`: `makeSchedulers()` (3 bộ lập lịch FSRS-6, docs/03 mục 1.6), interface `SchedulerPort`
- [x] Thang kỹ năng: mở khoá, gộp kỹ năng, cấp độ, "nhớ như in", kiểm tra lại khi R < 0.80
- [x] Tự chấm điểm (docs/03 mục 3) + chuẩn hoá đáp án + so khớp lemma (luật tự viết, dùng chung với `match`; không dùng compromise — chủ dự án chốt 2026-12-02)
- [x] `src/core/chunks/`: mini-ngôn ngữ `match`, bản TS **cho cùng kết quả** với `tools/validate_library.py` trên 17 cụm mẫu
- [x] `src/core/queue/`: `buildDailyQueue()` + bộ điều tiết tải (docs/03 mục 6–7), ngày học bắt đầu 4:00
- [x] Cụm cứng đầu + theo dõi cặp nhầm (docs/03 mục 5)
- [x] Trang `app#/lab/scheduler`: 4 biểu đồ ở docs/03 mục 10 (SVG tự vẽ hoặc thư viện biểu đồ nhẹ)

**Prompt gợi ý:**
> Làm GĐ 3 theo docs/03. Mọi hàm trong src/core nhận now làm tham số. Viết test trước cho các mục trong docs/03 mục 11, gồm bảng chuỗi tham chiếu ở mục 1.4. Sau đó làm trang lab/scheduler để tôi so sánh trực quan r = 0.85/0.90/0.95.

**Kiểm tra:** mọi test ở docs/03 mục 11 xanh; biểu đồ "luôn Good" khớp bảng mục 1.4; mô phỏng 90 ngày trong Lab cho số phút/ngày không vượt quá nhiều so với ngân sách.
**Xong khi:** test xanh, bạn đã xem biểu đồ và đồng ý.

**Đã kiểm tra (2026-12-02, chờ chủ dự án duyệt biểu đồ):** 1.180 test xanh. Trong Edge 158: bảng kịch bản GGGAGGGG khớp đúng mục 1.4; mô phỏng 90 ngày trung bình 18,6′/ngày, cao nhất 26,2′ (ngân sách 30′), học được 698 cụm. Ảnh: `docs/anh/gd3-lab-scheduler.png`.

---

## GĐ 4 — Màn ôn tập (2 buổi) ✔ xong 2026-12-02 (chủ dự án học thử: không thấy gì bất thường)
**Mục tiêu:** học được một phiên hoàn chỉnh với 17 cụm mẫu.
- [x] `services/tts.ts`: `speakOnce`, `speakChunked`, đúng 2 chế độ `slow` / `linked` (docs/06 mục 1). Lấy giọng từ Cài đặt; nếu chưa chọn thì tự chọn giọng "Natural" tiếng Anh, ưu tiên tên giống giọng nam (cùng luật xếp hạng như `tools/voice-lab.html`)
- [x] Màn **Cài đặt › Giọng đọc**: công tắc 2 chế độ (Đọc chậm / Nối âm bản xứ) và chọn giọng một lần trong 3–4 giọng nam gần mẫu. Không có thanh chỉnh tốc độ (chủ dự án chốt 2026-12-02). Lưu vào bảng `settings`
- [x] `services/sounds.ts`: 6 âm hiệu ứng tổng hợp bằng Web Audio (docs/06 mục 5)
- [x] Component `ReviewSession` + 3 loại thẻ (recognize kiểu trắc nghiệm, cloze có biến thể nghe-điền, produce viết/nói) + lật thẻ + hiện câu biến đổi
- [x] Nút "Thực ra mình đúng" / "Mình đoán mò"; phím tắt (docs/07 mục 6)
- [x] Màn kết thúc phiên: đúng/sai, cụm lên cấp, phút đã học, confetti
- [x] Trang `app#/lab/voice`: A/B `linked` vs `slow`, so với mẫu để tinh chỉnh thông số

**Kiểm tra:** phiên 10 thẻ từ dữ liệu mẫu; cố tình trả lời đúng/sai/gợi ý rồi xem `reviewLogs` có đúng điểm (1–4) và `auto` không; giả lập `now + 1 ngày` thì thẻ đến hạn xuất hiện đúng.
**Xong khi:** bạn tự học hết một phiên trên Edge thấy mượt và giọng đúng như đã chọn.

---

## GĐ 5 — Thư viện cụm, Chức năng 1 (2 buổi + thời gian duyệt dữ liệu) ✔ xong 2026-12-02
**Mục tiêu:** duyệt và học thư viện; có 300 cụm đầu tiên.
- [x] Màn Thư viện: lọc theo gói/cấp/chủ đề, tìm kiếm, đánh dấu "đã biết" (`#/library`; danh sách "đã biết" lưu ở bảng settings, đi theo bản sao lưu)
- [x] Màn Chi tiết cụm: 7 tab (docs/07 mục 3.3), mỗi câu có 🔊 (`#/chunk/<id>`; câu sai ở "Lỗi hay gặp" không đọc thành tiếng; 🎙 nhại theo để GĐ 9)
- [x] Màn **Duyệt dữ liệu**: đọc `data/library/drafts/*.json` → Chấp nhận / Sửa / Bỏ → ghi `reviewed: true` (`#/review-data`; lô nháp đóng gói lúc build; chấp nhận → vào thư viện học ngay; bản sửa kiểm cùng luật với `validate_library.py`; "Xuất lô đã duyệt" → đặt vào `data/library/`)
- [x] Lộ trình ngày: lấy cụm mới theo thứ tự docs/04 mục 6 (sổ tay ưu tiên trước) — `src/core/library/roadmap.ts`: chủ đề ưu tiên (chọn ở màn Thư viện) → gói A → cấp → tần suất NGSL; cặp `contrast` không giới thiệu cùng ngày
- [x] Tải NGSL vào `data/sources/` (ghi nguồn), chọn danh sách headword (`data/sources/ngsl-1.2/` + `ngsl-headwords.json`: 2.809 từ, 2.730 từ nội dung, xếp theo tần suất)
- [x] Sinh dữ liệu theo lô bằng `/sinh-cum`: **lô đầu 50 cụm**, kiểm tra, duyệt; rồi mới lên 300
  - 2026-12-02: 6 lô (A-A2 50, B 149, A-B1 46, C-B1 44) + 17 cụm mẫu = **306 cụm, tất cả `reviewed: true`** (chủ dự án giao Claude tự duyệt). Validate 306/306 sạch (chỉ cảnh báo thiếu IPA, để CMUdict điền ở GĐ 11f). App tự nạp `data/library/*.json`.

**Kiểm tra:** lô 50 cụm chạy `validate` sạch; duyệt 10 cụm trên app; lộ trình ngày chọn đúng số cụm do bộ điều tiết quyết định.
**Xong khi:** có ≥ 300 cụm `reviewed: true`. ✔ 306 cụm (2026-12-02).

### ★ MỐC A — Bắt đầu học thật mỗi ngày
Từ đây bạn dùng app hằng ngày trong lúc xây tiếp. Từ GĐ 6: vào **Dữ liệu & sao lưu** chọn thư mục `D:\ChunkUp\backups` một lần, app tự sao lưu mỗi tuần.

---

## GĐ 6 — Sao lưu & an toàn dữ liệu (½–1 buổi) ✔ xong 2026-12-02
- [x] Tự sao lưu mỗi tuần vào **`D:\ChunkUp\backups\`** (chủ dự án chốt 2026-12-02: mọi thứ gom về một chỗ). Chọn thư mục một lần bằng File System Access API, lưu handle trong IndexedDB; mất quyền thì trang chủ hiện nút "Cho phép ghi"; chưa chọn thư mục thì nhắc tải file về `Downloads`. Giữ 8 bản gần nhất. Thư mục `backups/` đã nằm trong `.gitignore`
- [x] Nút Xuất/Nhập trong Cài đặt (`#/settings/data`); khi nhập thì hỏi "Gộp" hay "Thay thế". Thay thế lưu bản `chunkup-safety-*.json` trước
- [x] Kiểm tra toàn vẹn: thẻ mồ côi, `dueAt` lỗi, log trỏ tới thẻ không tồn tại

**Kiểm tra:** gỡ extension, cài lại, nhập bản sao lưu; mọi số liệu (thẻ đến hạn, cấp độ, streak) phải giống trước khi gỡ.

**Đã kiểm tra (2026-12-02):** 1.593 test xanh (gộp, thay thế, file hỏng không mất gì, giữ 8 bản, mất quyền ghi). Trong Chrome headless (thư mục OPFS thay cho `D:\ChunkUp\backups`): máy A chưa chọn thư mục thì hiện nhắc; gán thư mục rồi mở trang chủ là tự ghi `chunkup-backup-*.json`, mở lại không ghi thêm; Thay thế tạo bản an toàn; máy B (profile trống, như cài lại) nhập file → đủ note/thẻ, gộp lần hai không thêm gì. Ảnh: `docs/anh/bk-*.png`.

---

## GĐ 7 — Sổ tay cá nhân, Chức năng 2 trong app (1 buổi) ✔ xong 2026-12-02
- [x] Form thêm cụm: dán câu → bôi cụm → gợi ý từ thư viện và luật tách cụm (docs/05 mục 4) → sửa → lưu
- [x] Danh sách sổ tay: lọc theo cấp/chủ đề/nguồn, tìm kiếm, sửa, gắn thẻ, xoá mềm
- [x] Nhập CSV (`chunk, meaning_vi, sentence`) từ app khác

**Kiểm tra:** thêm tay 5 cụm thì mỗi cụm có thẻ recognize; giả lập ngày hôm sau thì chúng nằm trong phiên ôn, trước cụm thư viện.

**Đã kiểm tra (2026-12-02):** 1.620 test xanh (gồm đúng tiêu chí trên). Trong Chrome: bôi "adjustments" trong câu dán vào → gợi ý cụm thư viện *make an adjustment to something* đứng đầu, kèm cụm theo luật; lưu được; nhập CSV 2 dòng hợp lệ + báo 1 dòng lỗi; tìm không dấu, xoá + hoàn tác đúng. Ảnh: `docs/anh/nb-*.png`. Gợi ý cụm dùng luật tự viết trong `src/core/chunks/suggest.ts` (không gán từ loại), nên đôi khi kèm gợi ý thừa; người dùng luôn sửa được.

---

## GĐ 8 — Extension tra từ (2 buổi) ✔ xong 2026-12-02
- [x] Content script: bôi đen / nhấp đúp / phím tắt → bong bóng trong Shadow DOM (docs/05 mục 2)
- [x] Adapter `freeDictionary`, `azureTranslator`, `libraryOnly` + cache 30 ngày
- [x] Gợi ý cụm (khớp thư viện + luật tách cụm), Lưu cụm / Lưu cả câu, menu chuột phải, badge
- [x] Ô "Tra nhanh" trong side panel

**Kiểm tra trên 5 trang:** một bài báo tiếng Anh, Wikipedia, README trên GitHub, một trang có iframe, một trang CSS phức tạp. Đo thời gian bong bóng hiện, kiểm tra bong bóng không vỡ giao diện trang.
**Xong khi:** lưu được cụm từ web và cụm đó xuất hiện trong sổ tay kèm câu gốc + link.

**Đã kiểm tra (Chrome, 2026-12-02):** bài báo The Guardian, Wikipedia, README GitHub, trang có iframe, trang CSS phức tạp (`html{font-size:10px}`, `!important` mọi nơi): bong bóng giữ nguyên cỡ chữ 14px, rộng 380px, không làm vỡ trang. Lần đầu (gọi mạng) 0,3–1,1 giây; tra lại (cache) 24–66 ms. Lưu từ Wikipedia → sổ tay có câu gốc + link "Spaced repetition - Wikipedia". Ảnh: `docs/anh/lk-*.png`. Không xin thêm quyền: chỉ thêm phím tắt `Alt+Q` (`commands`). Nghĩa tiếng Việt cần key Azure (Cài đặt › Dữ liệu › Tra từ trên web); mặc định "chỉ thư viện" nên chỉ có nghĩa từ cụm thư viện + định nghĩa tiếng Anh. Hạn chế: bong bóng trong iframe nhỏ không tràn ra ngoài khung (cuộn bên trong); nghĩa đầu tiên của từ điển cộng đồng đôi khi là nghĩa cổ.

---

## GĐ 9 — Nhại theo (1–2 buổi)
- [ ] **Bài thử đầu tiên:** micro + `webkitSpeechRecognition` trong side panel trên Edge, ghi kết quả vào `TIEN-DO.md`
- [x] Trang `mic-setup` xin quyền một lần
- [x] Module nhại theo: vòng từng cụm → cả câu, ghi âm, nhận dạng, so khớp từng từ, điểm %, nghe đối chiếu
- [x] Tiết kiệm dung lượng: chỉ giữ điểm + bản ghi gần nhất mỗi câu, trần 50 MB, xoá bản cũ nhất trước (docs/06 mục 6)
- [x] Trang `app#/lab/shadow`: dạng sóng + bảng so khớp cho 3 câu mẫu

**Kiểm tra:** đọc đúng, cố ý đọc thiếu từ, đọc sai từ; điểm và màu từ phải hợp lý.

**Đã kiểm tra (Chrome headless, 2026-12-02):** `#/lab/shadow` — 3 câu × (đúng / thiếu / sai) cho 100/83/89, 100/63/63, 100/73/77 %, màu từng từ đúng (ảnh `docs/anh/sh-1-lab.png`). Side panel với micro giả + nhận dạng giả: lượt 1 "adjustment" thiếu s → 83%, lượt 2 → 100% ✓ Đạt; DB giữ 1 dòng/câu, điểm tốt nhất, chỉ bản ghi mới nhất (`sh-2-sidepanel.png`). DB lên version 2 (thêm bảng `shadowing`, có test migration). Bảng này không vào file sao lưu. **Còn thiếu:** ô đầu tiên (thử micro + nhận dạng thật trên Edge) cần chủ dự án tự nói thử: mở side panel → Nhại theo.

### ★ MỐC B — Đủ 2 chức năng + extension

---

## GĐ 10 — Giờ vàng, động lực & thống kê (1–2 buổi) ✔ xong 2026-12-02
- [x] `chrome.alarms` → badge số thẻ đến hạn; thông báo giờ vàng (docs/03 mục 8)
- [x] Streak + ngày nghỉ phép, XP, mục tiêu ngày, vườn trí nhớ (docs/07)
- [x] Màn Thống kê: lịch nhiệt, tỉ lệ nhớ thực tế so với mục tiêu, dự báo 30 ngày, phân bố cấp
- [x] Mục **Dung lượng** trong Thống kê: tổng app đang dùng (`navigator.storage.estimate()`) + số bản ghi từng bảng, dung lượng bản ghi âm; nút dọn bản ghi âm

**Kiểm tra:** đặt giờ vàng sau 2 phút thì thông báo hiện; tạo dữ liệu giả 60 ngày thì biểu đồ hợp lý.

**Đã kiểm tra (Chrome, 2026-12-02):** nút "Thử: nhắc sau 2 phút" (Cài đặt › Dữ liệu › Giờ nhắc) → sau 2 phút có thông báo `chunkup-reminder`; báo thức `golden-0@19:30`, `golden-1@21:30`, `badge` mỗi 30 phút đã được tạo. Dữ liệu giả 60 ngày (686 lượt, bỏ 1 ngày mỗi 9 ngày): lịch nhiệt 54 ngày có học, chuỗi 20 ngày (tháng 11 bỏ 3 ngày nên vượt 2 phép → chuỗi dừng đúng chỗ), XP 6.860, tỉ lệ nhớ 89–91% so với mục tiêu, phân bố cấp, mục Dung lượng có đủ 7 bảng. Ảnh `docs/anh/st-1-stats.png`. Chưa làm: animation "cây nảy" khi lên cấp trong vườn (để chung với lần chỉnh giao diện sau).

---

## GĐ 11 — Nâng cao (tuỳ chọn, sau ≥ 1 tháng dùng thật)
- [x] **11a** Tối ưu tham số FSRS từ log của bạn; so FSRS-6 với FSRS-7 (docs/03 mục 9) — công cụ xong ở `#/lab/fsrs`; chạy lại trên log thật khi đủ 1.000 lượt ôn
- [ ] **11b** Kokoro TTS dựng sẵn âm thanh thư viện + vẽ chồng sóng âm khi nhại (docs/06 mục 4)
- [ ] **11c** AI (Claude API): tách cụm từ câu, chấm câu tự viết, sinh câu biến đổi
- [x] **11d** PWA cho điện thoại + đồng bộ (gộp log rồi chạy lại FSRS, docs/02 mục 7) — xong: build `npm run build:pwa`, đăng GitHub Pages, đồng bộ qua thư mục OneDrive (xem docs/09)
- [x] **11e** Trình xem PDF (PDF.js) trong extension để tra từ khi đọc paper — ✔ 2026-12-02: trang `pdf.html` (mở từ side panel hoặc chân trang chủ; chọn file / kéo thả / `?url=` nếu trang cho tải chéo). `pdfjs-dist` 6.5.438 (chủ dự án đồng ý thư viện nặng; chỉ nạp ở trang PDF: 449 KB + worker 1,27 MB, không vào content script). Kiểm trong Chrome: bôi đen "adjustments" trong PDF → câu ghép đúng qua nhiều dòng, gợi ý cụm thư viện, lưu vào sổ tay kèm nguồn "📄 mau.pdf · trang 1". Ảnh `docs/anh/pdf-1-viewer.png`.
- [x] **11f** Điền IPA tự động từ CMUdict cho toàn thư viện — ✔ 2026-12-02: `python tools/dien_ipa.py [--write]` điền 286 mục (chỉ mục chưa có IPA; đối chiếu 15 IPA viết tay của bản mẫu: khớp, chỉ khác /ə/ ở âm -tion, -sion và dấu nhấn phụ). Nguồn `tools/data/cmudict.dict` (BSD, kèm LICENSE). Sửa tay: email → /ˈiːmeɪl/.

---

## Việc song song: sinh dữ liệu thư viện
Làm được ngay từ GĐ 0 (bộ kiểm tra Python đã sẵn sàng):
- [x] `/sinh-cum A A2 50` → kiểm tra → Claude duyệt
- [x] `/sinh-cum A B1 50` → …
- [x] Đủ 300 cụm (gói khởi động) trước khi xong GĐ 5 (306 cụm)
