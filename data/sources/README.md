# Nguồn dữ liệu gốc

Đặt các danh sách từ đã tải về ở đây (ví dụ `ngsl-1.2.csv`) và ghi nguồn đầy đủ bên dưới.

## New General Service List (NGSL) 1.2
- 2.809 từ, phủ khoảng 92% tiếng Anh thông dụng.
- Tải tại: https://www.newgeneralservicelist.com (mục Word Lists → NGSL)
- **Đã tải 2026-12-02** vào `ngsl-1.2/`: `NGSL_12_stats.csv` (thứ hạng SFI, tần suất/triệu) và `NGSL_12_lemmatized_for_teaching.csv` (từ chính + các dạng từ). Không sửa tay hai file này.
- `ngsl-headwords.json` sinh từ hai file trên bằng `python -I tools/ngsl_headwords.py` (đánh dấu từ chức năng và từ đã có cụm trong thư viện). Dữ liệu phái sinh, cùng giấy phép CC BY-SA 4.0.
- Giấy phép: **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**
- Trích dẫn: Browne, C., Culligan, B. & Phillips, J. (2013). *The New General Service List*. Retrieved from https://www.newgeneralservicelist.com

> CC BY-SA nghĩa là phải ghi nguồn, và nếu phát hành lại dữ liệu phái sinh (ví dụ danh sách cụm dựa trên NGSL) thì phải dùng cùng giấy phép. Dùng cá nhân thì không vấn đề gì.

## (Tuỳ chọn) Các danh sách khác cùng dự án
- NAWL: từ học thuật
- TSL: từ TOEIC

Cùng giấy phép Creative Commons. Ghi nguồn tương tự khi dùng.

## (Tuỳ chọn) CMUdict để điền IPA
- https://github.com/cmusphinx/cmudict — giấy phép kiểu BSD
