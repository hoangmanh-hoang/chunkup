---
description: Sinh một lô cụm từ cho thư viện ChunkUp theo đúng schema
argument-hint: "<gói A|B|C> <cấp A2|B1|B2> <số lượng ≤ 50> [chủ đề]"
---
Sinh một lô cụm từ mới cho thư viện ChunkUp. Tham số: $ARGUMENTS

Quy tắc:
1. Đọc `docs/04-thu-vien-cum-tu.md`, `data/schema/chunk.schema.json`, và **bắt chước chất lượng** của `data/seed/starter-sample.json` (câu tự nhiên, ngữ cảnh đa dạng, tiếng Việt không dịch từng chữ).
2. Lấy mọi `id` và `chunk` đã có trong `data/seed/**` và `data/library/**`. **Không trùng.**
3. Chọn headword từ `data/sources/ngsl-headwords.json` (chạy `python -I tools/ngsl_headwords.py` trước để cập nhật cột `in_library`): ưu tiên `rank` nhỏ, `in_library: false`, bỏ `function_word` (trừ khung câu gói A cần giới từ). Điền `freq_rank` = `rank`. Động từ bất quy tắc dùng ở dạng quá khứ phải có trong `IRREGULAR` của **cả** `tools/validate_library.py` và `src/core/chunks/match.ts`, rồi chạy lại `python tools/xuat_match_fixture.py`.
4. Mỗi mục cần:
   - ≥ 3 câu ví dụ **tự viết**, dài 5–20 từ, ngữ cảnh khác nhau (đời thường / công sở / học thuật), có bản dịch tiếng Việt tự nhiên và trường `chunked` (chia cụm bằng ` | `);
   - ≥ 2 biến đổi với nhãn khác nhau;
   - `match` đúng mini-ngôn ngữ;
   - `contrast` và `common_errors` khi thực sự có ích;
   - `reviewed: false`.
5. Không chép câu hay định nghĩa từ từ điển có bản quyền.
6. Ghi ra `data/library/drafts/<YYYY-MM-DD>-<gói>-<cấp>.json` (một mảng JSON).
   **Chủ dự án giao Claude tự duyệt (2026-12-02):** sau khi bước 7 sạch, rà lại (chỉ giữ cụm thông dụng, câu tự nhiên), đặt `reviewed: true` rồi gộp vào `data/library/<gói>-<cấp>.json` và xoá file nháp. App tự nạp `data/library/*.json` khi build (`src/data/seed.ts`, theo dấu vân tay nội dung — không cần tăng số phiên bản).
7. Chạy `python tools/validate_library.py <file vừa tạo>`, tự sửa lỗi cho tới khi sạch. Báo cáo: số mục, danh sách cụm, các cụm đối chiếu còn thiếu (để làm lô sau).
8. Làm theo lô ≤ 50 mục. Nếu yêu cầu nhiều hơn 50, làm 50 rồi dừng lại hỏi tôi.
