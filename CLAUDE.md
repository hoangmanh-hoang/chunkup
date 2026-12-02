# CLAUDE.md — Hướng dẫn cho Claude Code (dự án ChunkUp)

## Bối cảnh
ChunkUp là app học tiếng Anh cá nhân của chủ dự án. App dạy học theo **cụm + khung câu** qua 4 tầng (Từ → Cụm → Cấu trúc → Tự biến đổi câu), có **sổ tay cá nhân** ôn tập ngắt quãng bằng **FSRS-6 + thang kỹ năng**, và **extension Edge/Chrome** tra từ kiểu DDict (dịch, đọc giọng trầm chậm, nhại theo, lưu để ôn).
- Chỉ có 1 người dùng, chạy trên Windows, trình duyệt chính là Microsoft Edge.
- Không có server. Dữ liệu nằm trong IndexedDB của extension.
- Người dùng giao tiếp bằng **tiếng Việt**.

## Đọc gì trước khi làm
1. `TIEN-DO.md`: đang ở giai đoạn nào, đã chốt gì (giọng đọc, ID extension…).
2. `docs/08-lo-trinh-xay-dung.md`: bước kế tiếp và tiêu chí xong.
3. Tài liệu theo chủ đề của bước: 01 ý tưởng · 02 kiến trúc · 03 thuật toán · 04 thư viện cụm · 05 extension · 06 giọng đọc/âm thanh · 07 giao diện.

Tài liệu mâu thuẫn với code đã có thì **hỏi lại**, không tự đoán.

Lệnh tắt `/buoc-tiep`, `/sinh-cum`, `/kiem-tra` có bản gốc trong `lenh-claude/`. Nếu `.claude/commands/` chưa có, đề nghị chủ dự án cho phép chép sang (xem `lenh-claude/HUONG-DAN.txt`).

## Công nghệ (đã chốt — hỏi trước khi đổi)
- **WXT** (Vite, Manifest V3) + React + TypeScript strict + Tailwind CSS
- Dexie.js (IndexedDB) · **ts-fsrs ≥ 6** dùng `DefaultScheduler({ version: 'FSRS-6' })` (không dùng `fsrs()` cũ, đã deprecated) · zod · luật dạng từ tự viết trong `src/core/chunks/match.ts` (chốt 2026-12-02: không dùng compromise vì ~266 KB; xem lại ở GĐ 8)
- motion (Framer Motion), canvas-confetti
- Vitest + fake-indexeddb; Playwright (tuỳ chọn)
- Node.js ≥ 22 (máy đang 22.14; ts-fsrs 6 khuyên 24 — chỉ cảnh báo EBADENGINE) · **npm** (không dùng pnpm) · Python 3 cho script trong `tools/`

## Lệnh (đã có từ Giai đoạn 1)
- `npm run dev`: chạy chế độ dev, mở Edge kèm extension, tự nạp lại khi sửa code (profile dev lưu ở `.wxt/edge-data`)
- `npm run build`: đóng gói vào `.output/edge-mv3` (bản dùng thật: nạp thư mục này vào Edge chính)
- `npm run typecheck` · `npm run lint` (Biome; `npm run lint:fix` để tự sửa) · `npm test` (Vitest)
- `npm run validate:data`: gọi `python tools/validate_library.py`
- `npm run sim`: mô phỏng tải ôn tập (`node tools/mo-phong-tai.mjs`)

## Quy ước code
- **Comment bằng tiếng Việt**, giải thích "vì sao" hơn là "làm gì". Tên biến/hàm bằng tiếng Anh.
- Chữ trên UI bằng tiếng Việt, gom vào `src/ui/strings.vi.ts`. Nội dung học bằng tiếng Anh.
- `src/core/**` là **logic thuần**: không dùng API trình duyệt, không gọi `Date.now()`/`new Date()` bên trong. Mọi hàm nhận `now: Date` làm tham số để test được và tái lập được.
- Mọi đọc/ghi DB đi qua `src/data/repositories/*`. Component không gọi Dexie trực tiếp.
- `reviewLogs` **chỉ thêm**, không sửa/xoá.
- Mọi bản ghi có `id` (UUID), `createdAt`, `updatedAt`. Xoá là xoá mềm (`deletedAt`).
- Đổi schema DB thì tăng version Dexie, viết migration và test migration.
- Mini-ngôn ngữ `match` bản TS phải cho **cùng kết quả** với `tools/validate_library.py` trên `data/seed/starter-sample.json`.
- Không dùng nội dung có bản quyền: định nghĩa/ví dụ của Oxford, Cambridge, Longman; hình ảnh hay linh vật của Mochi hoặc app khác. Câu ví dụ phải tự viết.

## Cách làm việc (bắt buộc)
1. Mỗi lần chỉ làm **một bước** trong lộ trình. Nêu kế hoạch ngắn (file sẽ tạo/sửa) trước khi code.
2. **Test trên mẫu nhỏ trước** (10 thẻ, 1 lô ≤ 50 cụm, 1 trang web), chạy ổn rồi mới chạy toàn bộ.
3. Mỗi bước phải có **kết quả nhìn thấy được** (trang lab, biểu đồ, ảnh chụp, bảng số liệu, log test) để chủ dự án đối chiếu trực quan.
4. Trước khi báo xong: `npm run typecheck && npm test && npm run lint` phải xanh.
5. Tick checkbox trong `docs/08-lo-trinh-xay-dung.md` và thêm 1 dòng nhật ký vào `TIEN-DO.md`.
6. Đề xuất commit message tiếng Việt, dạng `feat(review): ...`, `fix(scheduler): ...`.
7. **Hỏi trước khi:** thêm thư viện nặng (> 200 KB), dùng API trả phí, xin thêm quyền extension, xoá hoặc ghi đè dữ liệu người dùng, đổi thuật toán/ngưỡng ở docs/03.

## Bẫy đã biết
- **Cố định ID extension** bằng `manifest.key`. Nếu không, đổi thư mục hoặc cài lại sẽ ra ID mới và IndexedDB trông như mất hết.
- **Gỡ extension = mất dữ liệu.** Phải có sao lưu (GĐ 6). Trước đó, nhắc người dùng xuất JSON mỗi tuần.
- Service worker MV3 không có DOM và không phát âm thanh được. Phát giọng đọc ở trang (app, side panel, content script).
- Popup và side panel thường không hiện được hộp thoại xin quyền micro. Dùng trang `mic-setup` mở trong tab.
- UI của content script phải nằm trong **Shadow DOM** (`createShadowRootUi`) để không vỡ CSS trang web.
- Trình xem PDF của trình duyệt và Google Docs (vẽ bằng canvas) không bắt được bôi đen. Ghi rõ hạn chế, không cố hack.
- Giọng "Online (Natural)" của Edge cần mạng. Tên giọng hiện "undefined" thì cập nhật Edge.
- Ngày học bắt đầu **4:00 sáng**.
- Chrome/Edge **tự chèn CSS** vào trang extension: `body { font-family: Inter…; font-size: 75% }`. Mọi style nền cho `body` phải đặt **ngoài `@layer`** (xem `src/ui/styles.css`); chữ không gắn class cỡ sẽ thành 12px nếu quên.
- Import rõ ràng (`import { browser } from 'wxt/browser'`, `wxt/utils/define-background`…), không dựa vào auto-import.
- Không commit `package-lock.json` tạo trên Linux: thư viện native (Tailwind oxide, esbuild, Biome) cần bản Windows. Lockfile phải sinh trên máy Windows.
- ts-fsrs 6: card dùng camelCase (`dueAt`, `lastReviewAt`, `scheduleStatus`…). `review()` trả `{ card, revlog }` và không sửa card đầu vào.
