# Thư viện cụm từ

- `drafts/` chứa các lô mới sinh bằng lệnh `/sinh-cum`, **chưa duyệt** (`reviewed: false`).
- Thư mục này chứa các file chính thức, đã duyệt, đặt tên theo `<gói>-<cấp>.json` (ví dụ `A-A2.json`, `B-B1.json`).

Quy trình (chi tiết ở `docs/04-thu-vien-cum-tu.md`, mục 5):
1. `/sinh-cum A A2 50` → tạo `drafts/<ngày>-A-A2.json`
2. `python tools/validate_library.py data/library/drafts/<file>` → phải sạch lỗi
3. Claude tự rà & duyệt (chủ dự án giao, 2026-12-02); màn "Duyệt dữ liệu" trong app vẫn dùng được nếu muốn tự xem
4. `python -I tools/duyet_lo.py <file nháp> <gói>-<cấp>.json` → đặt `reviewed: true`, gộp vào file chính thức, xoá nháp
5. `npm run build` → app tự nạp mọi `data/library/*.json` (so dấu vân tay nội dung, giữ nguyên tiến độ học)

Hiện có (2026-12-02): `A-A2.json` 50 · `A-B1.json` 46 · `B-A2.json` 149 (gồm vài cụm B1) · `C-B1.json` 44 — cộng 17 cụm mẫu = **306 cụm**.
