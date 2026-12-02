# 05 — Extension tra từ kiểu DDict + nhại theo + lưu

## 1. Cách gọi
| Thao tác | Kết quả |
|---|---|
| Nhấp đúp vào một từ | hiện bong bóng ngay (tắt được trong Cài đặt) |
| Bôi đen cụm hoặc câu | hiện nút tròn nhỏ ChunkUp cạnh con trỏ; bấm vào để mở bong bóng |
| Phím tắt (gợi ý `Alt+Q`, đổi ở `edge://extensions/shortcuts`) | tra phần đang bôi đen |
| Chuột phải → "Lưu vào ChunkUp" | lưu thẳng, không mở bong bóng |
| Ô "Tra nhanh" trong side panel | dán chữ từ nơi extension không chạy được (PDF, Google Docs) |
| `Esc` hoặc bấm ra ngoài | đóng bong bóng |

## 2. Bong bóng (khung dây)
```
┌────────────────────────────────────────────────┐
│ adjustment  /əˈdʒʌstmənt/    🔊  🐢           ✕ │
│ (n) sự điều chỉnh                               │
│────────────────────────────────────────────────│
│ Trong câu:                                      │
│ "We need to make some **adjustments to** the    │
│  schedule."                           🔊 cả câu │
│ → Chúng ta cần điều chỉnh lịch một chút.        │
│────────────────────────────────────────────────│
│ 💡 Cụm gợi ý:  make an adjustment to sth        │
│    Khung: Someone makes an adjustment to sth    │
│    (có trong thư viện · B1)            [sửa ✎]  │
│────────────────────────────────────────────────│
│  [🎙 Nhại theo]    [⭐ Lưu cụm]    [Lưu cả câu]  │
└────────────────────────────────────────────────┘
```
Nếu cụm đã có trong sổ tay, nút Lưu đổi thành "✓ Đã lưu · cấp 3 🪴". Bấm vào để mở cụm đó trong app.

## 3. Luồng xử lý
```
content script
  ├─ bắt selection → lấy text + câu chứa nó
  │    (Intl.Segmenter('en', { granularity: 'sentence' }) trên khối văn bản cha)
  └─ gửi LOOKUP → background
background
  ├─ có trong cache (IndexedDB, khoá = text + câu)? → trả ngay
  ├─ chạy song song: từ điển (IPA, từ loại, định nghĩa EN) · dịch (nghĩa VI của từ và câu) · khớp cụm thư viện
  └─ ghép LookupResult → lưu cache → trả về
content script
  └─ vẽ bong bóng trong Shadow DOM (WXT createShadowRootUi); 🔊 phát giọng ngay trên trang
SAVE_NOTE → background → tạo Note + thẻ recognize → cập nhật badge → bong bóng hiện "✓ Đã lưu"
```
Mục tiêu tốc độ: bong bóng hiện trong < 300 ms nếu có cache, < 1,5 giây nếu phải gọi mạng (hiện khung trước, điền dần).

## 4. Gợi ý cụm quanh từ được chọn
1. **Khớp thư viện và sổ tay:** lemma hoá câu bằng compromise, chạy các mẫu `match` có chứa lemma của từ được chọn. Mẫu khớp dài nhất thắng.
2. **Luật tách cụm** (khi thư viện chưa có): lấy chuỗi theo từ loại quanh từ được chọn:
   - ĐỘNG TỪ + (mạo từ/tính từ)* + DANH TỪ (+ GIỚI TỪ): *make some adjustments to*
   - TÍNH TỪ + GIỚI TỪ: *responsible for*
   - ĐỘNG TỪ + GIỚI TỪ/TIỂU TỪ: *deal with, carry out*
   - DANH TỪ + GIỚI TỪ: *an increase in*

   Rồi chuẩn hoá về dạng gốc: *make an adjustment to sth*.
3. **AI (tuỳ chọn, GĐ 11c):** gửi câu và từ được chọn, nhận về JSON gồm cụm, khung, nghĩa và 2 câu biến đổi.

Người dùng luôn sửa được cụm trước khi lưu (ô nhập có sẵn gợi ý).

## 5. Nguồn tra từ & dịch (adapter, đổi được trong Cài đặt)
| Adapter | Dùng cho | Chi phí | Ghi chú |
|---|---|---|---|
| `freeDictionary`: `api.dictionaryapi.dev/api/v2/entries/en/<từ>` | IPA, từ loại, định nghĩa EN, đôi khi có file phát âm | miễn phí, không cần key | dữ liệu từ Wiktionary; dịch vụ cộng đồng, nên gọi vừa phải và cache |
| `azureTranslator` | nghĩa VI của từ (từ điển song ngữ) + dịch câu | gói F0 **miễn phí 2 triệu ký tự/tháng** | cần tài khoản Azure + key, thừa sức cho dùng cá nhân |
| `ai` (Claude API) | nghĩa theo ngữ cảnh + tách cụm | trả theo token | tuỳ chọn |
| `libraryOnly` | khi offline | 0 | chỉ cụm đã có trong thư viện/sổ tay |

- Cache mọi kết quả trong 30 ngày, nên tra lại là tức thì và tiết kiệm hạn mức.
- Các endpoint dịch "không chính thức" mà nhiều extension dùng có thể bị chặn bất cứ lúc nào và không được phép theo điều khoản. **Không** dùng làm mặc định.

## 6. Nhại theo (shadowing) trong side panel
1. Câu được chia theo cụm: `We need to | make some adjustments | to the schedule.`
2. **Vòng 1, từng cụm:** phát cụm 1 (chậm), bạn nói lại; rồi cụm 2…
3. **Vòng 2, cả câu:** phát cả câu ở tốc độ bạn chọn, bạn nói lại.
4. App ghi âm (MediaRecorder) và nhận dạng (SpeechRecognition), rồi so khớp từng từ:
   `We need to make ~~some~~ adjustment~~s~~ to the schedule` → 82%
5. Nghe đối chiếu: [▶ Mẫu] [▶ Bạn] [▶ Mẫu → Bạn]. Hiện dạng sóng bản ghi của bạn. Nếu câu có file âm thanh dựng sẵn (doc 06, GĐ 11b) thì vẽ chồng hai sóng âm để so.
6. Mục tiêu ≥ 80% từ khớp trong 3 lượt thì đạt ✓. Kết quả được lưu vào log nhưng **không** đổi điểm FSRS (nhại là luyện, không phải kiểm tra), trừ khi đang ở thẻ `produce`.

## 7. Quyền & giới hạn
- Content script chạy trên `<all_urls>` (cần để tra mọi trang) và `all_frames: true`. Nó không đọc gì ngoài phần bạn bôi đen và câu chứa phần đó.
- **Không hoạt động** trong trình xem PDF tích hợp của Edge/Chrome, Google Docs (vẽ bằng canvas), các trang `edge://` và cửa hàng tiện ích. Thay vào đó, dùng ô "Tra nhanh" trong side panel, hoặc (GĐ 11e) mở PDF bằng trình xem PDF.js riêng của extension, rất hữu ích khi đọc paper.
- **Micro:** popup và side panel thường không hiện được hộp thoại xin quyền micro. Lần đầu, mở trang `mic-setup.html` của extension trong một tab để cấp quyền; sau đó side panel dùng lại quyền này. Kiểm chứng ở bài thử đầu GĐ 9.

## 8. Cố định ID & bảo vệ dữ liệu
- Sinh cặp khoá RSA **một lần**, đưa public key vào `manifest.key` (WXT: `wxt.config.ts → manifest.key`). Private key cất ngoài repo (`*.pem` đã có trong `.gitignore`). Ghi ID extension vào `TIEN-DO.md`.
- Không cố định ID thì khi đổi thư mục hoặc cài lại, extension có ID mới và IndexedDB trông như "mất sạch".
- **Gỡ extension = xoá dữ liệu.** Phải có sao lưu tự động (GĐ 6) trước khi dùng lâu dài.
