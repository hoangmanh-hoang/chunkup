# ChunkUp — Học tiếng Anh theo cụm · nhớ như in

Ứng dụng học tiếng Anh **của riêng bạn**. App dạy **cụm từ + khung câu** để bạn tự viết được câu (không học từ đơn lẻ), kèm **sổ tay cá nhân ôn tập ngắt quãng** và **extension tra từ kiểu DDict**: dịch → nghe giọng trầm, chậm → nhại theo → lưu để ôn.

> **Trạng thái:** xong Giai đoạn 1. Extension đã có khung chạy được (popup, side panel, trang app, xin quyền micro). Các phần tiếp theo xây bằng Claude Code theo `docs/08-lo-trinh-xay-dung.md`. Tiến độ chi tiết ở `TIEN-DO.md`.

## Hai chức năng
| | Chức năng | Bạn làm | App làm |
|---|---|---|---|
| 1 | **Thư viện ~2.000 cụm lõi** | học cụm mới mỗi ngày theo 4 tầng (Từ → Cụm → Cấu trúc → Tự biến đổi) | sắp theo tần suất & trình độ, đọc mẫu ngắt theo cụm, cho luyện biến đổi câu |
| 2 | **Sổ tay cá nhân + ôn ngắt quãng** | gặp cụm hay ở đâu thì bôi đen → Lưu | tách cụm, tạo thẻ, nhắc ôn đúng "giờ vàng" đến khi **nhớ như in** thì cho nghỉ |

## Bắt đầu
1. **Nạp extension vào Edge:** mở `edge://extensions` → bật **Developer mode** → **Load unpacked** → chọn `D:\ChunkUp\.output\edge-mv3`. Ghim icon chú cú 🦉 lên thanh công cụ.
2. **Cài lệnh tắt cho Claude Code** (một lần). Trong PowerShell tại `D:\ChunkUp`:
   ```powershell
   New-Item -ItemType Directory -Force .claude\commands | Out-Null
   Copy-Item lenh-claude\*.md .claude\commands\
   ```
   (Xem thêm `lenh-claude\HUONG-DAN.txt`.)
3. **Xây tiếp:** mở terminal tại `D:\ChunkUp`, gõ `claude`, rồi gõ **`/buoc-tiep`** (đang tới GĐ 2: lõi dữ liệu).
4. **Giọng đọc:** không cần chọn ngay. App tự chọn giọng "Natural" tiếng Anh, bạn đổi sau trong Cài đặt (có từ GĐ 4). Muốn nghe thử sớm thì mở `tools/voice-lab.html` bằng Edge.

## Lệnh npm
| Lệnh | Việc |
|---|---|
| `npm run dev` | chạy chế độ dev: mở Edge kèm extension, sửa code là tự nạp lại |
| `npm run build` | đóng gói bản dùng thật vào `.output\edge-mv3` |
| `npm test` · `npm run typecheck` · `npm run lint` | kiểm tra code |
| `npm run validate:data` | kiểm tra dữ liệu cụm từ |
| `npm run sim` | mô phỏng tải ôn tập (so sánh 2 cấu hình) |

Node 22.14 trên máy dùng được. ts-fsrs 6 khuyên dùng Node 24 nên `npm install` hiện cảnh báo `EBADENGINE`; cảnh báo này vô hại.

## Lệnh Claude Code (sau khi chép vào `.claude\commands\`)
| Lệnh | Việc |
|---|---|
| `/buoc-tiep` | làm bước kế tiếp trong lộ trình |
| `/sinh-cum A B1 50` | sinh một lô cụm cho thư viện (gói, cấp, số lượng ≤ 50) |
| `/kiem-tra` | chạy toàn bộ kiểm tra, tóm tắt lỗi bằng tiếng Việt |

## Bản đồ tài liệu
| File | Nội dung |
|---|---|
| `CLAUDE.md` | quy ước cho Claude Code (được đọc tự động) |
| `TIEN-DO.md` | đang ở đâu, đã chốt gì, nhật ký |
| `docs/01-y-tuong-san-pham.md` | vấn đề, phương pháp 4 tầng, 2 chức năng, một ngày dùng app |
| `docs/02-kien-truc-ky-thuat.md` | extension là trung tâm, công nghệ, cấu trúc thư mục, mô hình dữ liệu |
| `docs/03-thuat-toan-on-tap.md` | FSRS-6 (công thức gốc), thang kỹ năng, tự chấm, nhớ như in, điều tiết tải, mô phỏng |
| `docs/04-thu-vien-cum-tu.md` | bao nhiêu cụm là đủ, loại cụm, nguồn & bản quyền, quy trình sinh + kiểm tra |
| `docs/05-extension-tra-tu.md` | bong bóng tra từ, gợi ý cụm, nguồn dịch, nhại theo, giới hạn |
| `docs/06-giong-doc-va-am-thanh.md` | giọng trầm chậm, đọc theo cụm, âm thanh hiệu ứng, ghi âm |
| `docs/07-giao-dien-va-dong-luc.md` | màu sắc, màn hình, vườn trí nhớ, động lực lành mạnh |
| `docs/08-lo-trinh-xay-dung.md` | **11 giai đoạn**: checklist, prompt gợi ý, cách kiểm tra |
| `data/seed/starter-sample.json` | 17 cụm mẫu chuẩn (allow sb to V, make an adjustment to, handle…) |
| `data/schema/chunk.schema.json` | cấu trúc bắt buộc của một cụm |
| `tools/voice-lab.html` | chọn giọng đọc (dùng được ngay) |
| `tools/validate_library.py` | kiểm tra dữ liệu cụm (dùng được ngay) |
| `tools/mo-phong-tai.mjs` | mô phỏng tải ôn tập (chạy sau GĐ 1) |
| `lenh-claude/` | 3 lệnh tắt cho Claude Code, chép vào `.claude\commands\` |

## Quyết định đã chốt (đổi được, nhưng ghi lý do vào TIEN-DO.md)
- **Nền tảng:** extension Edge/Chrome (Manifest V3) chứa luôn app học. Một kho dữ liệu, không server, không đăng nhập.
- **Thuật toán:** FSRS-6 (thư viện ts-fsrs) + **thang kỹ năng** 3 bậc: Nhận diện → Điền cụm → Tự viết & nhại.
- **"Nhớ như in"** = dự đoán 1 năm không ôn vẫn nhớ ≥ 90% (S ≥ 365 ngày ở kỹ năng Tự viết). Đạt mức này thì cụm được cho nghỉ.
- **Thời lượng:** ngân sách 30 phút/ngày. App tự điều chỉnh số cụm mới (tối đa 10/ngày, mô phỏng cho trung bình khoảng 6/ngày).
- **Thư viện:** 2.000 cụm lõi, bắt đầu bằng gói khởi động 300 cụm.
- **Giọng đọc:** giọng "Online (Natural)" của Edge, tốc độ 0.85, đọc ngắt theo cụm.
