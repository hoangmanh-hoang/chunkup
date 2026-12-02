# Tiến độ ChunkUp

**Giai đoạn hiện tại:** 6 — Sao lưu & an toàn dữ liệu · **★ Đã tới MỐC A: học thật mỗi ngày** (nhớ Xuất JSON ở `#/lab/data` mỗi tuần cho tới khi xong GĐ 6) (xem `docs/08-lo-trinh-xay-dung.md`)
**Đã xong:** GĐ 0 (phần máy móc) · GĐ 1 (khung extension) · GĐ 2 (lõi dữ liệu) · GĐ 3 (thuật toán ôn tập) · GĐ 4 (màn ôn tập) · GĐ 5 (thư viện 306 cụm)

## Quyết định đã chốt
- Tên dự án: ChunkUp (đổi được)
- Nền tảng: extension Edge/Chrome (MV3) chứa luôn app học
- Công cụ: WXT 0.21 · React 19 · TypeScript 7 · Tailwind 4 · Biome · Vitest · **npm** (không dùng pnpm) · Node 22.14 (ts-fsrs 6 khuyên Node 24, chỉ cảnh báo)
- Thuật toán: FSRS-6 qua ts-fsrs 6.0.1 (`DefaultScheduler({ version: 'FSRS-6' })`) + thang kỹ năng recognize → cloze → produce
- Độ nhớ mong muốn: recognize 0.85 · cloze 0.85 · produce 0.90
- Ngân sách: 30 phút/ngày · tối đa 10 cụm mới/ngày (bộ điều tiết tự giảm khi tải cao)
- "Nhớ như in": S(produce) ≥ 365 ngày và 3 lần gần nhất không quên → cho nghỉ; kiểm tra lại 1 lần khi R < 0.80
- Thư viện: 2.000 cụm lõi; gói khởi động 300 cụm
- Ngày học bắt đầu lúc 4:00 sáng
- Kiểu đọc: theo mẫu "Lạc Trị 34.m4a" (nam trầm ~111 Hz, nghỉ ~0,5 s giữa cụm). Chỉ 2 chế độ: **Đọc chậm** (mặc định) và **Nối âm bản xứ** (docs/06 mục 1)
- Giọng đọc: **chọn sau trong app** (Cài đặt › Giọng đọc, GĐ 4). Chưa chọn thì tự lấy giọng "Natural" tiếng Anh, ưu tiên tên giống giọng nam. Khi chọn xong, ghi lại ở đây:
  ```json
  { "voiceName": "Microsoft Brian Multilingual Online (Natural) - English (United States)", "mode": "slow" }
  ```
- **ID extension:** `ikpcgkhjmkpfhakbdhpmcbnohckobdnp` (cố định bằng `manifest.key` trong `wxt.config.ts`; khoá bí mật ở `.keys/`, không commit)

## Kết quả các bài thử
- 2026-12-02 · GĐ 1 trên Windows: `npm install` (164 gói) · typecheck ✔ · lint ✔ · test 56/56 ✔ · build ✔ (`.output\edge-mv3`, ~640 KB) · validate:data 17/17 ✔ · sim chạy được với Node 22.14
- 2026-12-02 · Chrome headless: 4 trang (app, popup, side panel, mic-setup) hiển thị đúng; popup ↔ nền PING → PONG ✔; ID trên trang khớp ID cố định ✔
- _(GĐ 9: micro + nhận dạng giọng nói trong side panel trên Edge: …)_

## Việc bạn cần làm tay
- [ ] Nạp `D:\ChunkUp\.output\edge-mv3` vào Edge (Developer mode → Load unpacked)
- [ ] Chép lệnh tắt `lenh-claude\*.md` vào `.claude\commands\` (xem README)
- [ ] (Nên làm) `git init` + commit đầu tiên

## Nhật ký
- 2026-12-01 — Tạo khung dự án: tài liệu thiết kế 01–08, CLAUDE.md, lệnh Claude Code, schema + 17 cụm mẫu (đã qua bộ kiểm tra), voice lab, công cụ mô phỏng tải.
- 2026-12-02 — GĐ 1 xong: khung WXT + 6 entrypoint, design tokens + font Be Vietnam Pro, icon chú cú, ID cố định, Biome + Vitest (56 test), ts-fsrs. Chuyển từ pnpm sang npm (máy không có pnpm). Sửa lỗi CSS do Chrome tự chèn vào trang extension (body 75%, font Inter) bằng luật ngoài `@layer`. Giọng đọc chuyển sang chọn trong app.
- 2026-12-02 — GĐ 2 ô 1: `src/core/types.ts` + `src/core/schemas.ts` (zod 4.6.7, ~95 KB sau minify, tắt JIT vì CSP của MV3). 106 test xanh; thử thêm 18.000 lượt ôn ngẫu nhiên đi qua JSON, 0 lỗi. Chốt: CardRow có đủ createdAt/updatedAt/deletedAt, ReviewLogRow chỉ có createdAt.
- 2026-12-02 — Chốt kiểu giọng đọc theo file mẫu, rút còn 2 chế độ; `Settings.voice` đổi thành `{ name, mode }` (trước khi tạo DB v1 nên không cần migration).
- 2026-12-02 — GĐ 2 ô 2: Dexie 4.4.7, DB v1 + 5 repository. Lượt ôn ghi thẻ + log trong một giao dịch; reviewLogs bị chặn sửa/xoá ở tầng DB; hai tab cùng nộp một thẻ thì chỉ nhận lần đầu. Bỏ index `retired` (IndexedDB không index boolean). 124 test xanh.
- 2026-12-02 — GĐ 2 ô 3: `src/data/seed.ts` nạp 17 cụm theo `LIBRARY_VERSION`, gọi từ background. Kiểm trong Edge 158 headless (profile tạm): library = 17, đóng mở lại vẫn 17, ID đúng, không lỗi console. 131 test xanh.
- 2026-12-02 — Chốt: sao lưu đặt ở `D:\ChunkUp\backups\` (GĐ 6). Dữ liệu học vẫn nằm trong hồ sơ Edge ở ổ C (tiện ích không ghi thẳng ra ổ đĩa được).
- 2026-12-02 — Chốt tiết kiệm ổ C: GĐ 9 chỉ giữ điểm + bản ghi âm gần nhất mỗi câu (trần 50 MB); GĐ 10 thêm mục Dung lượng trong Thống kê.
- 2026-12-02 — GĐ 2 ô 4: `src/data/backup.ts` xuất/nhập JSON (kèm mục xoá mềm, bỏ cache). Nhập chỉ vào máy chưa có dữ liệu học, kiểm liên kết thẻ↔note↔log, hỏng thì không ghi gì. Xuất → nhập → xuất ra đúng từng byte. 144 test xanh.
- 2026-12-02 — GĐ 2 xong: trang `#/lab/data` (đếm bản ghi + Xuất JSON bằng tải file, không cần quyền mới), router hash tối giản. Kiểm trong Edge: 17 cụm, xuất 28 KB, nhập lại được. Ảnh `docs/anh/gd2-lab-data.png`. 146 test xanh.
- 2026-12-02 — GĐ 3 ô 1: `src/core/scheduler/` (`makeSchedulers` + `SchedulerPort`, công thức FSRS-6 tự viết trong `curve.ts` để vẽ Lab). Cả 5 chuỗi tham chiếu docs/03 mục 1.4 khớp ±1 ngày. 165 test xanh.
- 2026-12-02 — GĐ 3 ô 2: `src/core/scheduler/ladder.ts` (mở khoá 3/10 ngày, gộp kỹ năng 21 ngày, cấp 0–5 + ⭐, kiểm tra lại khi R < 0.80). Gộp kỹ năng là một chiều (docs/03 không nói rõ; kỹ năng trên đã luyện luôn kỹ năng dưới). 189 test xanh.
- 2026-12-02 — GĐ 3 ô 3–4: mini-ngôn ngữ `match` bản TS (`src/core/chunks/match.ts`) khớp Python trên 906 phép so (bảng sinh bởi `tools/xuat_match_fixture.py`); tự chấm điểm (`src/core/grading/`). Chốt không dùng compromise (~266 KB), dùng luật dạng từ chung. Giới hạn đã biết: mẫu `allow [1-3] to [V]` lỏng, quên "to" sau tân ngữ vẫn khớp. 1.142 test xanh.
- 2026-12-02 — GĐ 3 ô 5–7: hàng đợi hằng ngày + điều tiết (`src/core/queue/`), cụm cứng đầu + cặp nhầm (`leech.ts`), mô phỏng tải chạy qua code thật (`src/core/sim/load.ts`), trang `#/lab/scheduler` 4 biểu đồ SVG tự vẽ. Mô phỏng bắt được lỗi: thẻ kỹ năng vừa mở khoá bị tính là cụm mới → đã sửa. 1.180 test xanh. Chờ chủ dự án xem biểu đồ để đóng GĐ 3.
- 2026-12-02 — GĐ 3 xong: chủ dự án đã xem và đồng ý các biểu đồ ở `#/lab/scheduler`.
- 2026-12-02 — GĐ 4 ô 1–2: `src/services/tts.ts` (2 chế độ slow/linked, chờ Edge nạp giọng, lưới an toàn khi onend không tới) + xếp hạng giọng `src/core/text/voices.ts` (cùng luật voice-lab); màn `#/settings/voice`. Trong Edge: 46 giọng tiếng Anh, app đề xuất 4 giọng nam Natural (Andrew, Brian), chọn/lưu chạy đúng. Ảnh `docs/anh/gd4-settings-voice.png`. Chủ dự án cần nghe bằng tai và chọn giọng.
- 2026-12-02 — Chủ dự án chọn giọng Brian Multilingual Online (Natural). Nghe thử thấy đọc chậm ngắt quá lâu → giảm nghỉ giữa cụm từ 500 ms xuống 150 ms (giọng Online tự trễ thêm mỗi cụm).
- 2026-12-02 — Đo trong Edge: giọng Online tự chèn lặng đầu/cuối mỗi lượt (~2 s cho cụm 2 từ), nên đọc riêng từng cụm luôn bị ngắt lâu dù giảm số nghỉ. Đổi chế độ Đọc chậm: đọc cả câu một lượt ở rate 0.85, chèn dấu phẩy tại ranh giới cụm (4,1 s thay vì 7,4 s).
- 2026-12-02 — GĐ 4 ô 3–6: âm hiệu ứng Web Audio; màn ôn tập `#/review` (thẻ giới thiệu cụm mới, 3 loại thẻ, nghe-điền, gợi ý, tự chấm, "Thực ra mình đúng"/"Mình đoán mò", phím tắt, tổng kết + XP + confetti); trang chủ hiện số thẻ đến hạn/cụm mới thật. Kiểm trong Edge: phiên cụm mới, thẻ Điền cụm, thẻ Tự viết đều ghi log đúng điểm/auto/hints. Phép thử bắt và sửa 3 lỗi: thẻ sai không quay lại trong phiên, phím H bị gõ vào ô nhập (đổi sang Alt+H khi đang gõ), câu biến đổi ưu tiên sai. 1.407 test xanh.
- 2026-12-02 — GĐ 4 ô 7: trang `#/lab/voice` (A/B nối âm vs đọc chậm, đo thời lượng). Đo trong Edge: cùng câu A 4,70 s, B 4,81 s — giọng Online gần như bỏ qua rate 0,85, chỉ dấu phẩy tạo khác biệt. Chờ chủ dự án học thử để đóng GĐ 4. Đang nghiên cứu khoa học trí nhớ (research_notes/) để đề xuất cải tiến thuật toán.
- 2026-12-02 — Nghiên cứu khoa học trí nhớ (báo cáo `reports/Nghiên cứu trí nhớ cho ChunkUp.md`, 28 đề xuất). Chủ dự án duyệt và đã áp dụng 6 mục ưu tiên cao: #1 XP +10/lượt; #2 Easy theo tốc độ chỉ thẻ nhận diện S ≥ 7; #3 Hard ở 2,5× có chuẩn hoá độ dài, bỏ qua > 90 s / rời tab, trung vị 100 lượt; #4 tối đa 3 lần sai/thẻ/ngày (3–5 → 8–12 → để mai); #6 chẩn đoán cụm cứng đầu + bài chữa 1 việc; #8 tối đa 2 giờ nhắc (tự chuyển cài đặt cũ). Đã sửa docs/02, 03, 07.
- 2026-12-02 — Kiểm 6 thay đổi trong Chrome 158 headless (Edge headless không khởi động được khi Edge chính đang mở): bảng chữa "quên nghĩa" hiện ở lần quên thứ 4, nút đánh dấu gắn nhãn `can-sua`, lần sai thứ 3 báo "để mai" và thẻ rời khỏi hàng đợi hôm nay, cài đặt cũ 3 giờ nhắc vẫn đọc được. Ảnh `docs/anh/nc-*.png`. 1.427 test xanh.
- 2026-12-02 — GĐ 4 xong: chủ dự án học thử một phiên trên Edge, không thấy gì bất thường. Bắt đầu GĐ 5.
- 2026-12-02 — GĐ 5 ô 1: màn Thư viện `#/library` (lọc gói/cấp/chủ đề/trạng thái, tìm kiếm không dấu, đánh dấu "đã biết" → không giới thiệu như cụm mới). Kiểm trong Chrome: tìm "cho phep" ra đúng 1 cụm, lọc gói B ra 7, cụm đã biết không vào phiên học. Ảnh `docs/anh/gd5-thu-vien.png`. 1.437 test xanh.
- 2026-12-02 — GĐ 5 ô 2: màn Chi tiết cụm `#/chunk/<id>`, 7 tab, mỗi câu đúng có 🔊 (tự nhiên) và 🐢 (chậm); câu sai bị gạch và không đọc thành tiếng (báo cáo nghiên cứu, câu 6). Mở từ màn Thư viện. Kiểm trong Chrome, ảnh `docs/anh/gd5-*.png`. 1.438 test xanh.
- 2026-12-02 — GĐ 5: chủ dự án cho phép tải NGSL 1.2 (2 file CSV chính thức, CC BY-SA 4.0) vào `data/sources/ngsl-1.2/`; `tools/ngsl_headwords.py` sinh `ngsl-headwords.json` (2.809 từ xếp theo tần suất, đánh dấu từ chức năng và từ đã có cụm). `/sinh-cum` dùng danh sách này.
- 2026-12-02 — GĐ 5: lô đầu 50 cụm gói A cấp A2 (`data/library/drafts/2026-12-02-A-A2.json`), câu ví dụ tự viết, lỗi hay gặp tập trung lỗi người Việt (explain me, be worry, interesting/interested...). Validate 50/50 sạch, toàn thư viện 67 mục không trùng. Thêm 8 động từ bất quy tắc vào `match` (Python + TS, bảng đối chiếu sinh lại). Chưa duyệt, chưa nạp vào app.
- 2026-12-02 — GĐ 5 ô 3: màn Duyệt dữ liệu `#/review-data` (Chấp nhận/Sửa/Bỏ, form sửa + JSON, kiểm chất lượng bản TS `src/core/library/validate.ts` cho cùng kết quả với Python trên 67 cụm, quyết định lưu trong settings và đi theo bản sao lưu, xuất lô đã duyệt). Kiểm trong Chrome: nhận/sửa/bỏ đúng, sửa sai bị chặn, file xuất đúng 2 cụm reviewed. Sửa lỗi đường dẫn mất dấu \ trong chữ hướng dẫn (có test). 1.527 test xanh.
- 2026-12-02 — Chủ dự án giao Claude tự duyệt thư viện lõi ("cứ thấy thông dụng là được"). Lô A-A2 (50 cụm, đều trong 2.000 từ NGSL đầu) → `data/library/A-A2.json`, reviewed. `src/data/seed.ts` giờ nạp starter + `data/library/*.json` theo dấu vân tay nội dung (bỏ LIBRARY_VERSION tăng tay). Thư viện: 67 cụm, 50 đã duyệt.
- 2026-12-02 — GĐ 5 ô lộ trình ngày: thêm `Settings.preferredTopics` (mặc định rỗng, bản lưu cũ tự nhận mặc định), chọn ở màn Thư viện; cụm mới theo chủ đề ưu tiên → gói A → cấp → tần suất; cặp `contrast` không cùng ngày. 1.535 test xanh.
- 2026-12-02 — GĐ 5 xong: thêm 5 lô (B phrasal 50, B collocation 50, B tính từ/danh từ + giới từ 49, A-B1 khung câu 46, C-B1 chủ đề 44) qua `tools/duyet_lo.py`; 17 cụm mẫu cũng duyệt → 306 cụm reviewed. Bổ sung ~50 động từ bất quy tắc vào `match` (Python + TS, bảng đối chiếu sinh lại). Kiểm trong Chrome (profile mới): thư viện 306, phiên học chạy, không lỗi. 1.576 test xanh. ★ MỐC A.
- 2026-12-02 — GĐ 6 xong: `#/settings/data` (chọn thư mục sao lưu bằng File System Access, tự sao lưu khi mở app nếu đủ 7 ngày, giữ 8 bản; Xuất/Nhập với Gộp hoặc Thay thế, Thay thế lưu bản an toàn trước; Kiểm tra toàn vẹn). Thanh nhắc ở trang chủ khi đến hạn mà chưa ghi được. Khoá `local:*` (handle thư mục) không đi theo file sao lưu. Kiểm trong Chrome: tự sao lưu, thay thế, nhập vào profile trống đều đúng. 1.593 test xanh.
- 2026-12-02 — GĐ 7 xong: sổ tay `#/notebook` (lọc cấp/chủ đề/nguồn/nhãn, tìm không dấu, sửa, xoá mềm + hoàn tác), form `#/notebook/add` (dán câu → bôi đen → gợi ý từ thư viện + luật tách cụm → sửa → lưu), nhập CSV. Cụm sổ tay ôn trước cụm thư viện mới. Kiểm trong Chrome đúng. 1.620 test xanh.
- 2026-12-02 — GĐ 8 xong: content script tra từ (bôi đen → nút tròn, nhấp đúp, Alt+Q, Esc/bấm ngoài để đóng) với bong bóng trong Shadow DOM; từ điển dictionaryapi.dev + Azure Translator (nếu có key) + cache 30 ngày trong storage.local; gợi ý cụm, Lưu cụm/Lưu cả câu kèm câu gốc + link, menu chuột phải lưu thẳng, badge +1; ô Tra nhanh trong side panel; mục Tra từ trên web trong Cài đặt › Dữ liệu. Kiểm 5 trang trong Chrome. 1.633 test xanh.
- 2026-12-02 — GĐ 9 (gần xong): nhại theo trong side panel (từng cụm → cả câu, ghi âm + nhận dạng, so từng từ có "gần đúng", điểm %, nghe Mẫu/Bạn/Mẫu→Bạn, dạng sóng), nút 🎙 Nhại theo trong bong bóng tra từ, `#/lab/shadow`. DB v2: bảng `shadowing` (1 dòng/câu, chỉ bản ghi gần nhất, trần 50 MB xoá cũ nhất trước). Chưa thử micro + nhận dạng thật trên Edge (cần chủ dự án). 1.645 test xanh.
- 2026-12-02 — GĐ 10 xong: huy hiệu số thẻ đến hạn (chrome.alarms 30 phút), 2 giờ nhắc (nhắc chính + nhắc cứu, không nhắc khi xong việc/vừa học 60 phút) chỉnh ở Cài đặt › Dữ liệu; chuỗi ngày với 2 ngày nghỉ phép/tháng, XP +10/lượt, vòng mục tiêu ngày ở trang chủ; màn `#/stats` (lịch nhiệt 26 tuần, tỉ lệ nhớ thực tế so với mục tiêu, dự báo 30 ngày + ngân sách, vườn trí nhớ, Dung lượng + nút dọn bản ghi âm). Kiểm trong Chrome với dữ liệu giả 60 ngày. 1.659 test xanh.
- 2026-12-02 — GĐ 11f xong: `tools/dien_ipa.py` đổi CMUdict (ARPAbet, Anh Mỹ) sang IPA, điền 286 IPA cho thư viện (không ghi đè IPA viết tay); validate_library hết cảnh báo "thiếu ipa". 1.659 test xanh.
- 2026-12-02 — GĐ 11e xong: trình xem PDF riêng (`pdf.html`, PDF.js 6.5.438) vẽ trang + lớp chữ để bôi đen, dùng lại bong bóng tra từ; lưu cụm ghi nguồn tên file + số trang. Tách `selectionContext` ra `src/ui/lookup/selection.ts` dùng chung với content script.
- 2026-12-02 — GĐ 11d xong (chờ đẩy lên GitHub): bản điện thoại PWA (`npm run build:pwa`, workflow `.github/workflows/pages.yml`), đồng bộ máy tính ↔ điện thoại qua file trong OneDrive; khi gộp, lấy lượt ôn của cả hai máy, xếp theo thời gian rồi tính lại FSRS. Ẩn tra từ/PDF/nhắc học ở bản điện thoại. Hướng dẫn: `docs/09-ban-dien-thoai.md`. 1.663 test xanh.
- 2026-12-02 — GĐ 11a (công cụ) xong: `src/core/scheduler/optimize.ts` chấm dự đoán (log loss, RMSE theo ô; bỏ lượt cùng ngày), chia 80/20 theo thẻ, tối ưu w FSRS-6 bằng tìm kiếm từng toạ độ, so với FSRS-7 mặc định. Trang `#/lab/fsrs`: chạy trên log của mình hoặc dữ liệu giả; nút áp dụng chỉ hiện khi bộ mới tốt hơn trên phần kiểm tra (lưu `settings.fsrsWeights`). Dữ liệu giả: log loss kiểm tra 0,2636 → 0,2546; FSRS-7 0,2690. Chưa đủ log thật (0 lượt) nên chưa đổi gì. Sửa lỗi lint tự đổi so sánh chuỗi ISO thành Math.max trong gộp đồng bộ. 1.668 test xanh.
