# ChunkUp — Học tiếng Anh theo cụm · nhớ như in

ChunkUp là app học tiếng Anh cá nhân. Thay vì học từ đơn lẻ, app dạy **cụm từ + khung câu** (ví dụ *make an adjustment to*, *allow sb to V*) để người học tự viết và nói được câu. App gồm hai phần dùng chung một kho dữ liệu:

- **Extension cho Edge/Chrome:** vừa là app học đầy đủ, vừa là công cụ tra từ trên mọi trang web (kiểu DDict).
- **Bản điện thoại (web app):** mở bằng trình duyệt, thêm vào màn hình chính như app thật, đồng bộ với máy tính qua OneDrive.

Không có server, không đăng nhập, không quảng cáo. Dữ liệu học nằm trong trình duyệt của chính bạn.

> **Dùng ngay trên điện thoại:** https://hoangmanh-hoang.github.io/chunkup/

---

## 1. Báo cáo tóm tắt

### Đã làm được (12/2026)
| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| 0–1 | Khung extension (WXT, Manifest V3), ID cố định, giao diện cơ bản | ✅ |
| 2 | Lõi dữ liệu: IndexedDB (Dexie), schema kiểm tra bằng zod, sao lưu/nhập JSON | ✅ |
| 3 | Thuật toán ôn tập FSRS-6 + **thang kỹ năng** 3 bậc (Nhận ra → Điền cụm → Tự viết & nhại) | ✅ |
| 4 | Giọng đọc (giọng Natural của Edge), 2 chế độ: đọc chậm ngắt cụm / đọc nối âm | ✅ |
| 5–6 | Thư viện **289 cụm** tự biên soạn (4 gói A2–B1), học 4 tầng, sao lưu tự động hằng tuần | ✅ |
| 7 | **Sổ tay cá nhân**: tự thêm cụm, nhập CSV, lọc theo cấp/chủ đề/nguồn | ✅ |
| 8 | **Tra từ trên web**: bôi đen → bong bóng dịch, nghe, lưu vào sổ tay (Alt+Q, nhấp đúp, chuột phải) | ✅ |
| 9 | **Nhại theo** (shadowing): ghi âm, nhận dạng giọng nói, chấm điểm từng từ | ✅ (chờ thử micro thật) |
| 10 | Thống kê & động lực: chuỗi ngày, XP, lịch nhiệt 26 tuần, tỉ lệ nhớ thực tế, nhắc học | ✅ |
| 11a | Tối ưu tham số FSRS từ lịch sử ôn của chính mình, so FSRS-6 với FSRS-7 | ✅ (chạy thật khi đủ 1.000 lượt) |
| 11d | Bản điện thoại + đồng bộ OneDrive | ✅ |
| 11e | Trình xem PDF có tra từ | ✅ |
| 11f | Phiên âm IPA tự động (CMUdict) cho thư viện | ✅ |
| — | Giao diện mới: nền hoa lá, khung nổi, hiệu ứng mượt, 6 linh vật để chọn | ✅ |

**Chất lượng:** 1.668 test tự động (Vitest), kiểm tra kiểu TypeScript strict, lint bằng Biome; mọi bước đều được thử trong trình duyệt thật trước khi chốt.

**Chưa làm (tuỳ chọn):** 11b giọng AI chạy trên máy (Kokoro), 11c chấm câu bằng AI (Claude API — tốn phí).

### Điểm khác biệt
- **Học cụm, không học từ:** mỗi cụm đi qua 4 tầng Từ → Cụm → Cấu trúc → Tự biến đổi câu.
- **Ôn đúng lúc sắp quên:** FSRS-6 (thuật toán ôn ngắt quãng hiện đại nhất, dùng trong Anki) dự đoán khả năng nhớ của từng kỹ năng, nhắc ôn khi xác suất nhớ tụt xuống mức mục tiêu.
- **"Nhớ như in" rồi cho nghỉ:** khi dự đoán 1 năm không ôn vẫn nhớ ≥ 90%, cụm được cho nghỉ để dành thời gian cho cụm mới.
- **Ngân sách 30 phút/ngày:** app tự điều chỉnh số cụm mới để không bị dồn bài.

---

## 2. Cách dùng

### Một ngày học
1. Mở app (bấm icon ChunkUp trên thanh công cụ → **Mở ChunkUp**, hoặc mở bản điện thoại).
2. Trang chủ cho biết hôm nay có bao nhiêu cụm đến hạn, bao nhiêu cụm mới, mất khoảng mấy phút → bấm **▶ Bắt đầu học**.
3. Mỗi thẻ: nghe – nhớ lại – tự chấm (Quên / Khó / Được / Dễ). App tự xếp lịch cho lần sau.
4. Xong việc thì vòng mục tiêu đầy, chuỗi ngày tăng 🔥.

### Lưu cụm hay gặp khi đọc web
- **Bôi đen** đoạn chữ → bấm nút nhỏ hiện cạnh chỗ chọn (hoặc **Alt+Q**, hoặc **nhấp đúp** vào một từ).
- Bong bóng hiện nghĩa, phiên âm, nút 🔊 nghe, 🎙 nhại theo, **Lưu** vào sổ tay (kèm câu gốc và link nguồn).
- Chuột phải → **Lưu vào ChunkUp** để lưu thẳng không cần mở bong bóng.
- Đọc PDF: chân trang chủ → **Mở PDF** (trình xem PDF có sẵn của trình duyệt không cho tra từ).

### Các trang khác
| Trang | Dùng để |
|---|---|
| Sổ tay | xem/sửa/lọc cụm đã lưu, thêm tay, nhập CSV từ app khác |
| Thư viện cụm | tìm cụm, nghĩa, câu ví dụ (gõ không dấu cũng được) |
| Thống kê | lịch nhiệt, tỉ lệ nhớ thật so với mục tiêu, dự báo tải 30 ngày, vườn trí nhớ |
| Cài đặt › Giọng đọc | chọn giọng, chế độ đọc |
| Cài đặt › Dữ liệu | sao lưu, nhập, đồng bộ điện thoại, giờ nhắc học, cách tra từ |
| Side panel (icon → bảng bên) | ôn nhanh, nhại theo, tra nhanh khi đang đọc |

Bấm vào linh vật ở góc trên trang chủ để đổi bạn đồng hành (cú, cáo, mèo, gấu trúc, chim cánh cụt, thỏ).

### Đồng bộ máy tính ↔ điện thoại
Chi tiết ở [docs/09-ban-dien-thoai.md](docs/09-ban-dien-thoai.md). Tóm tắt:
- **Máy tính:** Cài đặt › Dữ liệu › Đồng bộ → chọn thư mục `OneDrive\ChunkUp` một lần → mỗi lần bấm **🔄 Đồng bộ ngay**.
- **Điện thoại:** mở file `chunkup-sync-pc.json` để lấy dữ liệu máy tính; học xong bấm **Gửi file đồng bộ** → lưu vào OneDrive › ChunkUp.
- App gộp lượt ôn của cả hai máy rồi tính lại lịch, nên ôn xen kẽ hai nơi không mất lượt nào.

### Chế độ ngôn ngữ (VI / EN)
Bấm **VI | EN** ở góc trên trang chủ (hoặc Cài đặt › Dữ liệu › Ngôn ngữ). Chế độ **EN** không còn chữ Việt nào: giao diện, nghĩa của cụm và từ chính (định nghĩa tiếng Anh tự viết cho cả 306 cụm), khung câu, đáp án trắc nghiệm, bong bóng tra từ (dùng định nghĩa từ điển tiếng Anh, không gọi dịch Azure); câu dịch và ghi chú tiếng Việt bị ẩn. Sổ tay lưu nghĩa riêng cho mỗi chế độ. Chuyển lại VI là mọi thứ như cũ, tiến độ học giữ nguyên.

### ⚠️ Giữ dữ liệu an toàn
- **Gỡ extension = mất dữ liệu** (dữ liệu nằm trong trình duyệt). Hãy vào Cài đặt › Dữ liệu → chọn thư mục để app **tự sao lưu mỗi tuần**, hoặc bấm **Xuất file JSON**.
- Dữ liệu không gửi đi đâu, trừ khi bạn bật tra nghĩa qua Azure Translator (gửi đoạn chữ cần dịch sang Microsoft).

---

## 3. Cài đặt

### Cách A — Chỉ dùng bản điện thoại / web (dễ nhất)
1. Mở **https://hoangmanh-hoang.github.io/chunkup/** bằng Chrome (Android) hoặc Edge/Chrome trên máy tính.
2. Android: menu ⋮ → **Thêm vào màn hình chính**. Máy tính: biểu tượng "Cài đặt app" trên thanh địa chỉ.

Bản web tra từ bằng trang **🔎 Tra nhanh** (dán chữ vào), và trên Android: bôi đen ở app bất kỳ → **Chia sẻ → ChunkUp**. Bản web không có: bong bóng ngay trên trang web khác, trình xem PDF, nhắc học bằng thông báo.

### Cách B — Cài extension đầy đủ (Edge hoặc Chrome trên máy tính)
Cần: **Node.js ≥ 22** (https://nodejs.org) và **Git**.

```powershell
git clone https://github.com/hoangmanh-hoang/chunkup.git
cd chunkup
npm install
npm run build          # bản Edge → .output\edge-mv3   (Chrome: npm run build:chrome → .output\chrome-mv3)
```

Rồi nạp vào trình duyệt:
1. Mở `edge://extensions` (Chrome: `chrome://extensions`).
2. Bật **Developer mode** (Chế độ nhà phát triển).
3. **Load unpacked** (Tải tiện ích đã giải nén) → chọn thư mục `.output\edge-mv3`.
4. Ghim icon ChunkUp lên thanh công cụ. Bấm icon → **Mở ChunkUp**.

**Cập nhật bản mới:** `git pull` → `npm run build` → bấm ↻ ở thẻ ChunkUp trong trang extensions. Dữ liệu vẫn giữ nguyên.

> Đừng xoá rồi nạp lại extension, cũng đừng chuyển thư mục đi chỗ khác khi chưa sao lưu: trình duyệt sẽ coi là extension khác và dữ liệu trông như mất.

### Tuỳ chọn
- **Dịch câu bằng Azure Translator** (gói F0 miễn phí 2 triệu ký tự/tháng): tạo tài nguyên Translator trên Azure, dán key + vùng vào Cài đặt › Dữ liệu › Tra từ trên web. Không có key thì app vẫn tra được từ đơn (Free Dictionary) và cụm có trong thư viện.
- **Giọng đọc:** dùng giọng "Online (Natural)" của Edge (cần mạng). Tên giọng hiện "undefined" thì cập nhật Edge.

---

## 4. Cho người khác dùng

| Cách | Người nhận cần làm | Ghi chú |
|---|---|---|
| **Gửi link web** https://hoangmanh-hoang.github.io/chunkup/ | mở link, thêm vào màn hình chính | đơn giản nhất; mỗi người có dữ liệu riêng trong trình duyệt của họ |
| **Gửi link repo GitHub** | làm theo mục 3 Cách B | có đủ tính năng extension |
| **Gửi file zip đã build** | giải nén → Load unpacked như Cách B bước 1–4 | không cần Node/Git. Tạo zip bằng `npm run zip` (ra `.output\chunkup-*-edge.zip`) |

Lưu ý khi chia sẻ:
- Mỗi người học trên dữ liệu **của riêng họ**; không ai thấy dữ liệu của ai.
- Repo công khai chỉ chứa mã nguồn và thư viện cụm tự viết, **không** chứa dữ liệu học hay khoá bí mật (thư mục `.keys/` không được đưa lên).
- Nội dung thư viện là câu ví dụ tự viết; app không dùng định nghĩa/ví dụ của Oxford, Cambridge, Longman. Phiên âm IPA lấy từ CMUdict (giấy phép BSD, xem `tools/data/LICENSE-cmudict`).

---

## 5. Công nghệ

| Lớp | Công nghệ | Vì sao |
|---|---|---|
| Khung extension | **WXT 0.21** (Vite, Manifest V3) | build một lần ra cả Edge lẫn Chrome, tự nạp lại khi sửa code |
| Giao diện | **React 19** + **TypeScript strict** + **Tailwind CSS 4** | hiệu ứng bằng CSS thuần (transform/opacity) để mượt và nhẹ |
| Lưu trữ | **Dexie 4** (IndexedDB) + **zod 4** | dữ liệu có cấu trúc, kiểm tra hợp lệ khi đọc/ghi, có migration |
| Ôn tập | **ts-fsrs 6** (`DefaultScheduler`, FSRS-6) | thuật toán ôn ngắt quãng của open-spaced-repetition |
| Tối ưu tham số | tự viết (log loss, RMSE, tìm kiếm từng toạ độ) | bộ tối ưu chính thức cần PyTorch ~2 GB |
| Tra từ | Free Dictionary API, Azure Translator (tuỳ chọn), thư viện cụm nội bộ | kết quả lưu đệm 30 ngày |
| Giọng đọc / nhận dạng | Web Speech API của Edge (speechSynthesis, SpeechRecognition), MediaRecorder | không cần server |
| PDF | **pdfjs-dist 6** | vẽ trang + lớp chữ để bôi đen tra từ |
| Bản điện thoại | Vite build riêng (PWA, service worker), **GitHub Pages** + GitHub Actions | miễn phí, tự đăng khi đẩy code |
| Kiểm thử | **Vitest** + fake-indexeddb, Chrome headless | 1.668 test |
| Công cụ | Biome (lint/format), Python 3 (`tools/`: kiểm tra thư viện, điền IPA) | |

### Cấu trúc thư mục
```
entrypoints/   app (trang học), popup, sidepanel, content (tra từ trên web), background, pdf, mic-setup
src/core/      logic thuần (không dùng API trình duyệt): FSRS, thang kỹ năng, khớp cụm, thống kê, chấm nhại
src/data/      đọc/ghi IndexedDB qua repositories, sao lưu, đồng bộ
src/services/  giọng đọc, ghi âm, tra từ, tin nhắn giữa các phần extension
src/ui/        component dùng chung, chữ tiếng Việt (strings.vi.ts), CSS
pwa/           bản điện thoại
data/library/  thư viện cụm (JSON)
docs/          tài liệu thiết kế 01–09
tools/         script kiểm tra dữ liệu, điền IPA, mô phỏng tải ôn tập
```

### Lệnh cho người phát triển
| Lệnh | Việc |
|---|---|
| `npm run dev` | mở Edge kèm extension, sửa code là tự nạp lại |
| `npm run build` / `build:chrome` / `build:pwa` | đóng gói bản Edge / Chrome / điện thoại |
| `npm run zip` | đóng gói zip để gửi người khác |
| `npm test` · `npm run typecheck` · `npm run lint` | kiểm tra code |
| `npm run validate:data` | kiểm tra thư viện cụm |
| `npm run sim` | mô phỏng tải ôn tập |

### Tài liệu thiết kế
[01 ý tưởng](docs/01-y-tuong-san-pham.md) · [02 kiến trúc](docs/02-kien-truc-ky-thuat.md) · [03 thuật toán ôn tập](docs/03-thuat-toan-on-tap.md) · [04 thư viện cụm](docs/04-thu-vien-cum-tu.md) · [05 extension tra từ](docs/05-extension-tra-tu.md) · [06 giọng đọc](docs/06-giong-doc-va-am-thanh.md) · [07 giao diện](docs/07-giao-dien-va-dong-luc.md) · [08 lộ trình](docs/08-lo-trinh-xay-dung.md) · [09 bản điện thoại](docs/09-ban-dien-thoai.md) · Tiến độ: [TIEN-DO.md](TIEN-DO.md)
