# 06 — Giọng đọc trầm, chậm rãi & âm thanh sống động

## 1. Yêu cầu giọng
Trầm, ổn định, chậm rãi, rõ từng cụm. Dùng **cùng một giọng** ở mọi nơi (app, bong bóng, side panel).

**Mẫu chuẩn (chủ dự án chốt 2026-12-02):** file ghi âm "Lạc Trị 34.m4a", chỉ dùng làm mốc so sánh, không đưa vào dự án. Số đo (ước lượng bằng máy, file có tiếng ồn nền):

| Đại lượng | Giá trị |
|---|---|
| Cao độ giọng (F0) trung vị | ~111 Hz, nửa giữa 101–119 Hz (giọng nam trầm, đều) |
| Nghỉ giữa cụm | ~0,5 giây (0,33–0,79); chiếm khoảng 1/4 thời gian |
| Độ dài mỗi cụm | khoảng 1–3 giây |
| Tốc độ chung, tính cả nghỉ | khoảng 100 từ/phút (số từ lấy từ nhận dạng máy, chưa chắc) |

**App chỉ có đúng 2 chế độ đọc:**

| `voice.mode` | Tên trên giao diện | Cách phát | Thông số khởi điểm |
|---|---|---|---|
| `slow` (mặc định) | Đọc chậm | cả câu **một lượt**, dấu phẩy ở ranh giới cụm (theo `chunked`) để giọng tự ngắt ngắn | rate 0.85 |
| `linked` | Nối âm bản xứ | cả câu liền một lượt để giọng neural tự nối âm | rate 1.0 |

**Vì sao không đọc riêng từng cụm (đo trong Edge 2026-12-02, giọng Brian Multilingual):** mỗi lượt đọc giọng Online tự chèn khoảng lặng đầu/cuối và chờ mạng ~0,35–0,48 s. 3 cụm đọc riêng mất ~7,4 s; cả câu một lượt có dấu phẩy chỉ 4,1 s. Đọc riêng từng cụm (ví dụ khi nhại theo, GĐ 9) vẫn dùng `speakOnce` cho từng cụm.

Thông số là hằng số trong code, không cho chỉnh trên giao diện. **Giọng đã chọn (2026-12-02): Microsoft Brian Multilingual Online (Natural).** Ở GĐ 4 nghe so với mẫu rồi tinh chỉnh một lần. Giọng chọn **một lần** trong vài giọng nam Natural gần mẫu nhất; Web Speech không tái tạo được đúng giọng của người trong file.

## 2. Mặc định: Web Speech API + giọng "Online (Natural)" của Edge
- Trên Microsoft Edge, `speechSynthesis.getVoices()` có thêm các giọng neural của Microsoft, tên dạng `Microsoft <Tên> Online (Natural) - English (United States)`. Các giọng này miễn phí, chất lượng cao và **cần mạng**.
- **Cách chọn (một lần):** mở `tools/voice-lab.html` bằng Edge, lọc "Natural" + English, tick 2–3 giọng nam, bấm **So sánh**, ⭐ chọn giọng gần mẫu ở mục 1 nhất. Danh sách giọng tuỳ máy và phiên bản Edge.
- **Chưa chọn thì sao?** App tự chọn giọng "Natural" tiếng Anh, ưu tiên tên giống giọng nam (cùng luật xếp hạng với voice lab). Không có giọng Natural thì dùng giọng tiếng Anh đầu tiên.
- **Thông số:** theo 2 chế độ ở mục 1. `pitch` luôn 1.0: đừng hạ pitch với giọng neural vì dễ méo. Muốn trầm thì **chọn giọng vốn trầm**.
- **Sự cố đã biết:**
  - Có lúc Edge trả về tên giọng dạng "Microsoft undefined Online (Natural)". Cập nhật Edge rồi khởi động lại là hết.
  - Máy công ty có thể bị chính sách (`ConfigureOnlineTextToSpeech`) tắt giọng online.
- **Dự phòng:** nếu không có giọng Natural (ví dụ trên Chrome), ưu tiên "Google UK English Male" / "Google US English", rồi đến giọng Windows (David, Mark…).

## 3. Đọc theo cụm (vừa chậm rãi, vừa dạy cách ngắt cụm)
Web Speech không hỗ trợ ổn định thẻ ngắt SSML. Cách đã chốt (`src/services/tts.ts`): đọc cả câu **một lượt** và chèn dấu phẩy tại ranh giới cụm, để giọng tự ngắt ngắn và tự nhiên:
```ts
// "The manager | allows staff | to listen." → "The manager, allows staff, to listen."
const text = mode.joinChunks ? withChunkCommas(splitChunks(chunked)) : splitChunks(chunked).join(' ');
await speakOnce(text, voice, mode.rate, signal);
```
- Lấy ranh giới cụm từ trường `chunked` (dấu ` | `) trong dữ liệu.
- **Không** phát từng cụm thành nhiều lượt: giọng Online tự chèn khoảng lặng đầu/cuối mỗi lượt nên câu bị ngắt quá lâu (mục 1). Khi thật sự cần một cụm riêng (nhại theo từng cụm, GĐ 9) thì gọi `speakOnce` cho cụm đó.
- Giữ tham chiếu tới mọi utterance đang phát, vì có trình duyệt "quên" gọi `onend` khi utterance bị thu gom bộ nhớ; thêm lưới an toàn hết giờ.
- Câu ví dụ ngắn (5–20 từ) nên không vướng lỗi Chrome tự ngắt utterance dài khoảng trên 15 giây.

## 4. Nâng cao (GĐ 11b): Kokoro TTS dựng sẵn file âm thanh
- **Kokoro-82M** là mô hình TTS mở (giấy phép Apache-2.0), chạy cục bộ bằng Python, hoặc trong trình duyệt bằng bản ONNX qua kokoro-js.
- Giọng nam nên nghe thử: `am_michael`, `am_fenrir`, `bm_george`, `bm_lewis`.
- Lợi ích khi dựng sẵn âm thanh cho thư viện (đọc ở tốc độ 0.85):
  - **offline** và **đồng nhất**;
  - **có dạng sóng** để so với bản ghi của bạn khi nhại. Web Speech không xuất được file âm thanh nên không làm được việc này.
- Ước tính dung lượng: 2.000 cụm × 4 câu × ~25 KB (Opus) ≈ 200 MB. Lưu ngoài gói extension, nạp dần vào IndexedDB hoặc phục vụ từ thư mục `D:\ChunkUp-audio`.

## 5. Âm thanh hiệu ứng (tổng hợp bằng Web Audio, không lo bản quyền)
| Sự kiện | Âm thanh | Gợi ý tổng hợp |
|---|---|---|
| Đúng | "ting" trong trẻo | sine C6 → E6, mỗi nốt 80 ms, envelope nhanh |
| Đúng nhanh (Easy) | "ting-ting-ting" | C6 → E6 → G6 |
| Sai | "bụp" mềm, không chói | triangle 196 Hz, 120 ms, nhỏ dần |
| Lên cấp | hợp âm rải | C5-E5-G5-C6, mỗi nốt 90 ms |
| Xong phiên | fanfare ngắn + confetti | C5-G5-C6 + canvas-confetti |
| Nhớ như in 🌟 | chuông lấp lánh | sine 1568 Hz + 2093 Hz, vang nhẹ |

Âm lượng mặc định 0.4, có nút tắt nhanh. Tôn trọng `prefers-reduced-motion` cho hiệu ứng hình. **Giọng đọc luôn ưu tiên hơn hiệu ứng:** khi đang đọc thì hạ âm hiệu ứng xuống.

## 6. Ghi âm & nhận dạng giọng nói (cho nhại theo)
- **Ghi:** `MediaRecorder` (webm/opus). Để tiết kiệm ổ C (chủ dự án chốt 2026-12-02): chấm xong thì **chỉ giữ điểm và bản ghi gần nhất** của mỗi câu; tổng bản ghi quá **50 MB** thì xoá bản cũ nhất trước.
- **Nhận dạng:** `webkitSpeechRecognition` (lang `en-US`, `interimResults: true`). Đây là dịch vụ trực tuyến của trình duyệt, nên phải thử thực tế trên Edge ở đầu GĐ 9.
- **So khớp:** chuẩn hoá, căn chỉnh theo từ (Levenshtein trên token), rồi tô màu từ đúng / thiếu / sai.
- **Phương án offline (để sau):** chạy Whisper nhỏ ngay trong trình duyệt bằng transformers.js. Cách này nặng.

## 7. Kiểm tra trực quan (khi làm GĐ 4 và GĐ 9)
- Trang Lab `#/lab/voice`: cùng một câu, `linked` và `slow` (A/B), hiện thời lượng từng cụm.
- Trang Lab `#/lab/shadow`: dạng sóng bản ghi + bảng so khớp từ cho 3 câu mẫu (đọc đúng / cố ý đọc thiếu từ / đọc sai từ).
