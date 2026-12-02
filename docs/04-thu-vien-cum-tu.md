# 04 — Thư viện cụm lõi: bao nhiêu là đủ & làm thế nào

## 1. Con số đề xuất: **2.000 cụm lõi**
Cơ sở:
- **NGSL 1.2** (New General Service List) có 2.809 từ, phủ khoảng **92% tiếng Anh hằng ngày**. Các cụm của ChunkUp xoay quanh những từ này, nên học cụm cũng là học luôn từ.
- Để **tự viết và nói**, giá trị nhất là khung câu và collocation của khoảng 800–1.000 từ tần suất cao: động từ, danh từ, tính từ "giàu cụm".
- 2.000 cụm × 3–5 câu ví dụ ≈ 8.000 câu, đủ để não rút ra quy luật mà không quá tải.

| Gói | Số cụm | Nội dung | Ví dụ |
|---|---|---|---|
| **A**. Khung câu & mẫu động từ | 300 | xương sống ngữ pháp để tự đặt câu | allow sb to V · It takes sb + time + to V · be used to V-ing |
| **B**. Collocation thông dụng | 1.200 | động từ + danh từ, tính từ + danh từ, động từ + giới từ, danh từ + giới từ, trạng từ + tính từ | make a decision · heavy traffic · depend on · an increase in · highly likely |
| **C**. Cụm theo chủ đề | 500 | công sở (200), đời sống (150), học thuật/viết báo cáo (150) | meet a deadline · run errands · play a key role in |
| **Tổng** | **2.000** | | |

Chia theo trình độ: A2 khoảng 600, B1 khoảng 800, B2 khoảng 600. Cụm bạn tự lưu vào sổ tay **không giới hạn** và được ưu tiên khi ôn.

### Bao lâu học xong? (theo mô phỏng ở doc 03 mục 7)
Với ngân sách **30 phút/ngày**, bộ điều tiết cho trung bình **khoảng 6 cụm mới/ngày**:
- 300 cụm (gói khởi động): khoảng **1 tháng**
- 1.000 cụm: khoảng **4,5 tháng**
- Gần đủ 2.000 cụm: khoảng **10 tháng**

Mỗi cụm cần khoảng 9 tháng để đạt "nhớ như in". Muốn nhanh hơn thì tăng ngân sách phút, đừng tăng số cụm mới cố định.

## 2. Các loại cụm (trường `type`)
| type | Mô tả | Ví dụ |
|---|---|---|
| `pattern` | mẫu động từ có chỗ trống | allow sb to V; prevent sb from V-ing |
| `collocation` | từ hay đi cùng nhau | make a decision; meet a deadline |
| `phrasal` | cụm động từ / động từ + giới từ | depend on; deal with |
| `fixed` | cụm cố định | take sth into account; in charge of |
| `frame` | khung câu, nối ý | It is worth V-ing; It takes sb + time + to V |

## 3. Cấu trúc một mục
Schema đầy đủ ở `data/schema/chunk.schema.json`, 17 mẫu chuẩn ở `data/seed/starter-sample.json`.
- **Bắt buộc:** id, type, pack, headword, pos, meaning_vi, chunk, pattern, meaning_vi_chunk, examples (≥ 3, mỗi câu có en + vi), variations (≥ 2, nhãn khác nhau), match (≥ 1), level, topics, reviewed.
- **Nên có:** ipa, contrast (cụm dễ nhầm), common_errors, notes_vi, `chunked` (câu chia cụm bằng ` | ` để đọc chậm và nhại theo).

Ví dụ rút gọn:
```json
{
  "id": "allow-sb-to-v", "type": "pattern", "pack": "A",
  "headword": "allow", "pos": "verb", "ipa": "/əˈlaʊ/", "meaning_vi": "cho phép",
  "chunk": "allow someone to do something", "pattern": "allow + O + to V",
  "meaning_vi_chunk": "cho phép ai làm gì",
  "examples": [{ "en": "The manager allows staff to listen to music.", "vi": "Quản lý cho phép nhân viên nghe nhạc.",
                 "chunked": "The manager | allows staff | to listen to music." }],
  "variations": [{ "label": "bị động", "en": "Staff are allowed to listen to music.", "vi": "Nhân viên được phép nghe nhạc." }],
  "contrast": [{ "chunk": "allow for something", "meaning_vi": "tính đến, chừa chỗ cho", "example": { "en": "We should allow for delays.", "vi": "Nên tính đến việc bị trễ." } }],
  "match": ["allow [1-3] to [V]", "be [0-2] allow to [V]"],
  "level": "A2", "topics": ["office", "daily"], "reviewed": false
}
```

### Mini-ngôn ngữ `match` (để khớp cụm trong câu)
- Một từ thường là **lemma**: `allow` khớp allows, allowed, allowing.
- `[1-3]` = chen 1–3 từ bất kỳ; `[0-2]` = 0–2 từ.
- `[V]` = động từ nguyên mẫu; `[V-ing]` = danh động từ; `[N]` = cụm danh từ (1–4 từ).
- Một cụm có thể có nhiều mẫu, ví dụ `["take [1-4] into account", "take into account [N]"]`.
- Bản cài đặt tham khảo (Python) nằm trong `tools/validate_library.py`. Bản TypeScript trong app (`src/core/chunks/`) **phải cho cùng kết quả** trên 17 cụm mẫu.

## 4. Nguồn & bản quyền
- **NGSL 1.2** của Browne, Culligan & Phillips, giấy phép **CC BY-SA 4.0** (được dùng cả thương mại, phải ghi nguồn và chia sẻ tương tự). Tải từ newgeneralservicelist.com về `data/sources/` và ghi trích dẫn trong `data/sources/README.md`.
- Cùng dự án còn có các danh sách CC tương tự cho học thuật (NAWL) và TOEIC (TSL) nếu muốn thêm gói.
- **Không** chép định nghĩa hay câu ví dụ từ Oxford, Cambridge, Longman. Câu ví dụ do Claude sinh mới rồi bạn duyệt.
- IPA nên điền tự động từ CMUdict (giấy phép BSD), chuyển ARPAbet sang IPA bằng script, thay vì để AI tự đoán.

## 5. Quy trình sản xuất dữ liệu (theo lô nhỏ)
```
NGSL (2.809 từ) ── chọn ~1.000 từ "giàu cụm" ──▶ danh sách headword theo tần suất
      │
      ▼  Claude Code:  /sinh-cum <gói> <cấp> <số lượng ≤ 50>
data/library/drafts/<ngày>-<gói>-<cấp>.json
      │
      ▼  python tools/validate_library.py <file>     (schema + luật chất lượng)
      ▼  Claude tự rà & duyệt (chủ dự án giao, 2026-12-02) → reviewed = true
         (màn "Duyệt dữ liệu" trong app vẫn có, dùng khi muốn tự xem)
      ▼
data/library/<gói>-<cấp>.json  ──▶ app nạp vào IndexedDB khi khởi động (theo số phiên bản)
```
- **Bắt đầu** với gói khởi động **300 cụm** (gói A và phần đầu gói B). Dùng thật 2 tuần, chỉnh schema và luật, rồi sinh tiếp 200 cụm mỗi lô.
- Có thể làm **song song** với việc xây app (từ Giai đoạn 0), vì bộ kiểm tra Python đã chạy được.

### Luật kiểm tra chất lượng (đã cài trong `tools/validate_library.py`)
1. Đúng schema; `id` duy nhất, dạng kebab-case; không trùng cụm.
2. Mỗi câu ví dụ **khớp ít nhất một mẫu `match`**, để chắc câu thật sự chứa cụm.
3. Câu ví dụ dài 5–20 từ và không trùng câu với cụm khác.
4. Nếu có `chunked` thì bỏ ` | ` phải ra đúng câu `en`.
5. `variations` có ít nhất 2 nhãn khác nhau.
6. Cảnh báo khi thiếu IPA hoặc thiếu lỗi hay gặp. Liệt kê các cụm đối chiếu chưa có mục riêng để làm gợi ý cho lô sau.

Kiểm tra bằng mắt (khi duyệt): câu tiếng Việt tự nhiên, không dịch từng chữ; ví dụ đa dạng ngữ cảnh (đời thường, công sở, học thuật); cụm thật sự thông dụng.

## 6. Thứ tự giới thiệu
- Trong cùng một cấp, đi theo `freq_rank` (NGSL); gói A trước để có "xương sống".
- Bạn chọn chủ đề ưu tiên (ví dụ: công sở + học thuật).
- Không giới thiệu hai cụm đang nằm trong `contrast` của nhau trong cùng ngày. Bài đối chiếu chỉ xuất hiện sau khi cả hai đạt cấp 2.
