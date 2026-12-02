# 03 — Thuật toán ôn tập ngắt quãng ("nhớ như in")

Thuật toán có 3 lớp:
1. **Lõi FSRS-6:** mô hình trí nhớ, dự đoán xác suất bạn còn nhớ từng thẻ theo thời gian.
2. **Thang kỹ năng:** mỗi cụm có 3 kỹ năng (Nhận diện → Điền cụm → Tự viết & nhại). Kỹ năng được mở khoá dần, và kỹ năng cao "bao" kỹ năng thấp.
3. **Điều phối:** tự chấm điểm, xây phiên học hằng ngày, điều tiết tải theo ngân sách thời gian, xử lý cụm cứng đầu, giờ vàng và tiêu chí "nhớ như in".

> **Không tự viết lại FSRS.** Dùng thư viện **ts-fsrs ≥ 6** qua `DefaultScheduler({ version: 'FSRS-6' })`. Công thức dưới đây để hiểu, để viết test và để vẽ biểu đồ ở trang Lab.

---

## 1. Lõi FSRS-6

### 1.1 Ba đại lượng của mỗi thẻ
| Ký hiệu | Tên | Ý nghĩa |
|---|---|---|
| R | Retrievability (khả năng nhớ lại) | xác suất nhớ ra **ngay lúc này**, từ 0 đến 1 |
| S | Stability (độ bền) | số ngày để R giảm từ 100% xuống **90%** |
| D | Difficulty (độ khó) | từ 1 đến 10; thẻ càng khó thì S tăng càng chậm |

Điểm đánh giá G: 1 = Again (quên), 2 = Hard, 3 = Good, 4 = Easy.

### 1.2 Công thức (giữ nguyên văn nguồn)
Nguồn: wiki *The Algorithm* của open-spaced-repetition (các mục FSRS-6, FSRS-5, FSRS-4.5, FSRS v4) và tài liệu API của ts-fsrs. Tham số là w₀…w₂₀.

**Đường cong quên (FSRS-6)**
$$R(t,S) = \left(1 + factor \cdot \frac{t}{S}\right)^{-w_{20}}, \qquad factor = 0.9^{-\frac{1}{w_{20}}} - 1$$
Do đó luôn có R(S, S) = 0.9.

**Khoảng ôn tiếp theo** (dạng FSRS-4.5; ở FSRS-6 thì DECAY = −w₂₀ và FACTOR = factor ở trên)
$$I(r,S) = \frac{S}{FACTOR}\cdot\left(r^{\frac{1}{DECAY}} - 1\right)$$
Trong đó r là độ nhớ mong muốn (desired retention). Khi r = 0.9 thì I = S.

**Độ bền ban đầu:** $S_0(G) = w_{G-1}$, sau đó giới hạn $S_0 = \max\{S_0, 0.1\}$

**Độ khó ban đầu:** $D_0(G) = w_4 - e^{w_5\cdot(G-1)} + 1$, sau đó giới hạn trong [1, 10]

**Cập nhật độ khó**
$$\Delta D(G) = -w_6\cdot(G-3)$$
$$D' = D + \Delta D \cdot \frac{10 - D}{9} \qquad \text{(giảm chấn tuyến tính)}$$
$$D'' = w_7 \cdot D_0(4) + (1-w_7)\cdot D' \qquad \text{(hồi quy về trung bình)}$$

**Độ bền sau khi nhớ được**
$$S'_r(D,S,R,G) = S\cdot\left(e^{w_8}\cdot(11-D)\cdot S^{-w_9}\cdot\left(e^{w_{10}\cdot(1-R)}-1\right)\cdot w_{15}(\text{nếu } G=2)\cdot w_{16}(\text{nếu } G=4) + 1\right)$$
Nhớ được vào lúc R càng thấp (sắp quên) thì S tăng càng mạnh. Đây là lý do ôn **đúng ngày đến hạn** hiệu quả hơn ôn sớm. Điều này đúng ở cấp **ngày**; không có bằng chứng rằng ôn đúng giờ chính xác trong ngày tốt hơn (báo cáo nghiên cứu 2026-12-02, câu 8).

**Độ bền sau khi quên**
$$S'_f(D,S,R) = w_{11}\cdot D^{-w_{12}}\cdot\left((S+1)^{w_{13}}-1\right)\cdot e^{w_{14}\cdot(1-R)}$$
Ràng buộc trong ts-fsrs: khi bật học ngắn hạn, $S'_f \in \min\{\max\{S'_f, 0.01\}, \frac{S}{e^{w_{17}\cdot w_{18}}}\}$; khi tắt, $\min\{\max\{S'_f, 0.01\}, S\}$.

**Ôn trong cùng ngày (FSRS-6)**
$$S'(S,G) = S\cdot e^{w_{17}\cdot(G-3+w_{18})}\cdot S^{-w_{19}}$$

**Tham số mặc định FSRS-6** (khớp với `default_w` trong ts-fsrs 6.0.1)
```
w = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796,
     1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542]
```
Khi một thẻ mới được đánh giá lần đầu: S₀ = 0.21 ngày (Again), 1.29 (Hard), 2.31 (Good), 8.30 (Easy).

### 1.3 Chọn độ nhớ mong muốn r
Với w₂₀ mặc định = 0.1542 thì factor ≈ 0.9803. Tỉ lệ khoảng ôn so với độ bền:

| r | I / S | Nhận xét |
|---|---|---|
| 0.80 | 3.32 | ôn rất thưa, quên nhiều |
| 0.85 | 1.91 | dùng cho kỹ năng dễ (Nhận diện, Điền cụm) |
| **0.90** | **1.00** | dùng cho kỹ năng khó nhất (Tự viết) |
| 0.95 | 0.40 | khoảng ôn ngắn hơn ~2,5 lần |

**Giờ vàng** là thời điểm R(t, S) rơi xuống r. Đó chính là `dueAt` mà FSRS tính ra.

### 1.4 Chuỗi tham chiếu (đã chạy thật bằng ts-fsrs 6.0.1, tham số mặc định, tắt fuzz, luôn trả lời Good đúng hạn)
| Cấu hình | Khoảng ôn liên tiếp |
|---|---|
| r = 0.90, bước học 1m/10m | 10m → 2d → 11d → 46d → 163d → 498d |
| r = 0.90, không bước học | 3d → 14d → 57d → 196d → 586d |
| r = 0.85, bước học 1m/10m | 10m → 4d → 31d → 174d → 776d |
| r = 0.85, không bước học | 4d → 31d → 173d → 773d |
| r = 0.90, không bước học: Good ×3 → **Again** → Good ×4 | 3d → 14d → 57d → **10m** → 3d → 8d → 19d → 42d (D tăng từ 2.1 lên 7.3) |

Dùng bảng này cho **test hồi quy** (dung sai ±1 ngày). Nếu nâng cấp ts-fsrs làm lệch kết quả thì phải xem CHANGELOG trước khi sửa test.

### 1.5 Vì sao chọn FSRS-6 mà không dùng FSRS-7 (mặc định mới của ts-fsrs 6)
- FSRS-6 đã có **công thức công bố đầy đủ** (mục 1.2) nên kiểm chứng được từng con số.
- Với FSRS-7, ts-fsrs bật `allowModelOverride` mặc định, nên mô hình có thể **ghi đè bước học**. Chạy thử với luôn Good: 4.8d → 26.2d → 92.4d → 293d → 885d, ngay lần đầu đã nhảy 4.8 ngày.
- Hướng đi: bọc lập lịch sau một interface `SchedulerPort`. Sau khi có ≥ 1.000 lượt ôn, **so FSRS-6 với FSRS-7 trên chính log của bạn** (GĐ 11a) rồi mới đổi.

### 1.6 Cấu hình ts-fsrs
```ts
import { DefaultScheduler, Rating } from 'ts-fsrs';

// Mỗi kỹ năng một bộ lập lịch: cùng mô hình & tham số, khác độ nhớ mong muốn và bước học
export async function makeSchedulers(s: Settings) {
  const base = { version: 'FSRS-6' as const, enableShortTerm: true, relearningSteps: ['10m'],
                 enableFuzz: true, maximumInterval: 3650 };
  return {
    recognize: await DefaultScheduler({ ...base, desiredRetention: s.retention.recognize, learningSteps: ['1m', '10m'] }),
    cloze:     await DefaultScheduler({ ...base, desiredRetention: s.retention.cloze,     learningSteps: [] }),
    produce:   await DefaultScheduler({ ...base, desiredRetention: s.retention.produce,   learningSteps: [] }),
  };
}
// Dùng: const { card, revlog } = sch.recognize.review({ card, grade: Rating.Good, now });
// R hiện tại: sch.recognize.model.forgettingCurve(card, elapsedDays)
```

---

## 2. Thang kỹ năng: học theo cụm, không theo từ

### 2.1 Ba kỹ năng
| Kỹ năng | Tầng | Câu hỏi | Bạn làm | Mở khoá khi |
|---|---|---|---|---|
| `recognize` Nhận diện | 1–2 | câu ví dụ **mới** (tự phát âm, ngắt theo cụm), cụm được tô đậm | chọn nghĩa đúng trong 4 lựa chọn (đáp án nhiễu lấy từ cụm cùng chủ đề/cấp) | ngay khi học |
| `cloze` Điền cụm | 2–3 | câu **mới** bị khuyết cụm kèm nghĩa tiếng Việt; 50% lượt là biến thể **nghe rồi điền** (không hiện câu) | gõ cụm đúng dạng (allows, allowed…) | S(recognize) ≥ 3 ngày |
| `produce` Tự viết & nhại | 4 | câu tiếng Việt + gợi ý khung câu | viết (hoặc nói) cả câu tiếng Anh, rồi nhại theo bản mẫu | S(cloze) ≥ 10 ngày |

### 2.2 Gộp kỹ năng (giảm tải)
Kỹ năng cao bao hàm kỹ năng thấp:
- S(cloze) ≥ 21 ngày → cho `recognize` **nghỉ**.
- S(produce) ≥ 21 ngày → cho `cloze` **nghỉ**.

Về lâu dài mỗi cụm chỉ còn 1 thẻ `produce`, nên số lượt ôn không phình to.

### 2.3 Luật "anh em" và xoay vòng câu ví dụ
- Mỗi note chỉ xuất hiện **1 kỹ năng mỗi ngày**: chọn kỹ năng có R thấp nhất, các kỹ năng khác dời sang hôm sau.
- Mỗi lượt ôn chọn câu ví dụ **ít dùng gần đây nhất** (gồm câu thư viện, câu gốc từ web, câu bạn tự viết) và không lặp câu của lượt trước.

### 2.4 Độ nhớ mong muốn & bước học theo kỹ năng (cấu hình đề xuất)
| Kỹ năng | r | Bước học trong ngày | Thời gian/lượt (ước lượng ban đầu) |
|---|---|---|---|
| recognize | 0.85 | 1m → 10m | 6 giây |
| cloze | 0.85 | không (đã quen cụm) | 10 giây |
| produce | 0.90 | không | 18–25 giây |

Thời gian/lượt sẽ được thay bằng **trung vị thật** của bạn sau khoảng 50 lượt mỗi kỹ năng.

---

## 3. Tự chấm điểm (không bắt bạn tự bấm 4 nút)

| Kết quả | Điểm FSRS |
|---|---|
| Sai, bỏ qua, hoặc bấm "Chưa nhớ" | 1 Again |
| Đúng nhưng phải xem gợi ý, hoặc sai chính tả nhẹ / sai dạng từ (vẫn chấp nhận), hoặc chậm hơn **2,5×** thời gian kỳ vọng | 2 Hard |
| Đúng, tốc độ bình thường | 3 Good |
| Đúng, nhanh hơn 0,5× thời gian kỳ vọng, không gợi ý — **chỉ thẻ nhận diện**, đang ở trạng thái ôn (không vừa quên), S ≥ 7 ngày | 4 Easy |

Chỉnh theo báo cáo nghiên cứu 2026-12-02 (đề xuất #2, #3; chủ dự án duyệt): thời gian trả lời là tín hiệu nhiễu (chỉ 39,8% người dùng Anki có thứ tự thời gian khớp với điểm), nên dùng thận trọng:
- **Thời gian kỳ vọng** = trung vị × hệ số độ dài câu (số từ ÷ 10, giới hạn 0,6–1,8).
- Lượt **quá 90 giây** hoặc **rời tab giữa chừng**: không dùng thời gian để chấm (đúng → Good) và không đưa vào trung vị.
- Thẻ điền cụm và tự viết **không bao giờ** được Easy theo tốc độ: gõ nhanh không có nghĩa là nhớ chắc hơn.
- **Trung vị** được tính riêng cho từng kỹ năng, trên **100** câu trả lời đúng gần nhất. Chưa đủ 10 câu đúng thì dùng ước lượng ở mục 2.4 (produce lấy 21,5 giây, giữa 18–25).
- Luôn có nút **"Thực ra mình đúng"** (khi gõ nhầm) và **"Mình đoán mò"** để sửa điểm. Khi người dùng sửa, ghi `auto = false` vào log.

### Chấm đáp án gõ
1. Chuẩn hoá: chữ thường, bỏ dấu câu, gộp khoảng trắng, mở rộng viết tắt (don't → do not).
2. So khớp **theo lemma** bằng luật tự viết dùng chung với mini-ngôn ngữ `match` (-s/-ed/-ing + danh sách bất quy tắc; không dùng compromise vì nặng ~266 KB): allows/allowed/allowing đều khớp `allow`. Đúng từ nhưng sai dạng thì tính Hard.
3. Chấp nhận lỗi gõ nhỏ: khoảng cách Levenshtein ≤ 1 (với từ ≤ 6 ký tự) hoặc ≤ 2 (từ dài hơn), tính là Hard.
4. Thẻ `produce` đạt khi (a) câu **chứa đúng khung cụm** (khớp mẫu `match`) **và** (b) độ giống với một câu mẫu (token F1) ≥ 0.6. Nếu không chắc, app hiện câu mẫu và để bạn tự chọn Again/Hard/Good. Như vậy trung thực hơn để máy chấm sai.
5. (Tuỳ chọn, GĐ 11c) Gửi câu tự viết cho AI chấm ngữ pháp và gợi ý sửa.

---

## 4. Cấp độ & tiêu chí "nhớ như in"

| Cấp | Tên | Điều kiện | Trong vườn |
|---|---|---|---|
| 0 | Hạt | chưa học | 🌰 |
| 1 | Mầm | đang học Nhận diện, S(recognize) < 3 | 🌱 |
| 2 | Chồi | đã mở Điền cụm | 🌿 |
| 3 | Cây non | đã mở Tự viết | 🪴 |
| 4 | Cây lớn | S(produce) ≥ 30 ngày | 🌳 |
| 5 | Ra hoa | S(produce) ≥ 120 ngày | 🌸 |
| ⭐ | **Nhớ như in** | S(produce) ≥ **365** ngày **và** 3 lần ôn produce gần nhất không có Again | 🌟 |

**Định nghĩa:** "nhớ như in" nghĩa là *dự đoán sau 1 năm không ôn vẫn nhớ ≥ 90%*, tức S ≥ 365 (vì R(S, S) = 0.9).
Nếu luôn nhớ, một cụm đạt mức này sau khoảng **9 tháng** kể từ lúc bắt đầu học. Đến chặng cuối, các lần ôn đã cách nhau khoảng 6 tháng nên rất nhẹ.

**Khi đạt "nhớ như in":**
- `retireOnMastery = true` (mặc định, đúng ý "nhớ như in thì thôi"): mọi thẻ của cụm nghỉ, không vào hàng đợi nữa.
- `recheckBelowR = 0.80` (nên bật): khi R dự đoán rơi dưới 80% thì cho ôn lại **một lần**. Với S = 586 ngày, mốc này khoảng 3,3 × S ≈ 5 năm sau. Nhớ thì nghỉ tiếp; quên thì quay lại cấp 4.

---

## 5. Cụm "cứng đầu" và cụm hay nhầm

**Cụm cứng đầu (leech):** khi một kỹ năng bị quên ≥ 4 lần, gắn cờ `leech`, **chẩn đoán nguyên nhân** từ log rồi chữa **một việc**, khoảng 1–3 phút (báo cáo nghiên cứu 2026-12-02, đề xuất #6; thay cho liệu trình cũ "làm mọi thứ một lúc" vốn quá nặng):

| Nguyên nhân (thứ tự xét) | Dấu hiệu trong log | Bài chữa |
|---|---|---|
| Nhầm cụm | ≥ 2 lần trả lời khớp mẫu của một cụm khác | Bài đối chiếu: 2 câu, chọn cụm đúng cho từng câu |
| Quên nghĩa | ≥ 1/2 số lần quên ở thẻ nhận diện | Xem lại nghĩa + 3 câu ví dụ có tiếng Việt |
| Không dùng được | ≥ 1/2 số lần quên ở thẻ tự viết, thẻ điền cụm đã bền (S ≥ 10) | Xem khung + câu mẫu + 1 câu biến đổi, viết **một** câu của mình |
| Quên mặt chữ (mặc định) | còn lại | Chép lại một câu có cụm (tô đậm) |

- **Không** bắt viết câu riêng khi người học chưa nhớ được hình thức cụm: viết câu sớm làm hại việc học hình thức (Barcroft 2004).
- Bài chữa **không** ghi điểm FSRS; lịch ôn đã được xử lý ở lượt vừa quên. Luôn có nút "Thẻ này chưa tốt — đánh dấu để sửa" (gắn nhãn `can-sua`).

Nếu sau đó vẫn quên thêm 4 lần, app gợi ý tạm hoãn (suspend). ts-fsrs 6 có sẵn middleware tạm hoãn cụm cứng đầu (tuỳ chọn bật); có thể dùng nó hoặc tự viết theo luật trên.

**Theo dõi nhầm lẫn:** khi bạn trả lời cụm B cho câu hỏi của cụm A, ghi lại cặp (A, B). Cặp nhầm ≥ 2 lần thì tạo **bài đối chiếu** (2 câu, chọn cụm đúng cho từng câu), và không giới thiệu A, B mới trong cùng một ngày.

---

## 6. Xây phiên học mỗi ngày

"Ngày học" bắt đầu lúc **4:00 sáng**, nên học lúc 23h vẫn tính là hôm nay.

```
buildDailyQueue(now, settings):
  1. due  = các thẻ chưa nghỉ có dueAt ≤ cuối ngày học
  2. Luật anh em: mỗi note giữ 1 thẻ (R hiện tại thấp nhất)
  3. Sắp xếp theo R hiện tại tăng dần (thẻ sắp quên nhất lên trước)
  4. Nếu tổng thời gian dự kiến > 1,5 × ngân sách → cắt bớt; phần dư rải dần sang các ngày sau ("chế độ giải cứu")
  5. newToday = điềuTiết(dựBáoPhút)                       ← mục 7
  6. Chọn cụm mới: sổ tay trước (bạn tự chọn nên quan trọng hơn), rồi tới lộ trình thư viện;
     bỏ cụm đang là cặp dễ nhầm với một cụm mới khác của hôm nay
  7. Trộn xen kẽ: tránh 2 thẻ cùng kỹ năng hoặc cùng chủ đề đứng liền nhau
  8. Trong phiên: thẻ sai quay lại sau 3–5 thẻ, sai lần 2 thì sau 8–12 thẻ; **sai lần 3 trong ngày thì để mai** (không hỏi lại hôm đó, kể cả mở phiên mới). Thẻ đúng nhưng còn bước học sắp đến hạn quay lại sau 3–5 thẻ. Đúng 1 lần mỗi ngày là đủ; lặp thêm trong ngày lợi ích giảm dần (Rawson & Dunlosky; Rohrer 2005) — báo cáo nghiên cứu 2026-12-02, đề xuất #4.
```

## 7. Điều tiết tải theo ngân sách thời gian (quan trọng)

**Vấn đề (đã mô phỏng):** nếu cố định 10 cụm mới mỗi ngày và giữ đủ bước học, tải ôn ở tháng thứ 2–5 lên **50–60 phút/ngày**. Mức này dễ khiến bỏ cuộc.

**Luật điều tiết:** gọi F là số phút ôn dự báo cho hôm nay (tính từ thẻ đến hạn × thời gian/lượt), B là ngân sách (mặc định 30 phút).
```
F ≤ 0.7·B          → học đủ newCap cụm mới (mặc định 10)
0.7·B < F < B      → giảm tuyến tính
F ≥ B              → 0 cụm mới, hôm nay ôn là chính (app báo nhẹ nhàng)
```

**Kết quả mô phỏng** (`node tools/mo-phong-tai.mjs`, 300 ngày, thư viện 2.000 cụm, người học nhớ đúng theo R dự đoán):

| Cấu hình | Phút/ngày TB (đỉnh) | Cụm mới TB/ngày | Đã học sau 300 ngày | Mốc 1.000 cụm | Nhớ như in sau 300 ngày |
|---|---|---|---|---|---|
| **Đề xuất** (mục 2.4) | **21′ (26′)** | **6,3** | **1.880** | ngày 133 | 101 |
| Đủ bước học, r = 0.9 cho cả 3 | 26′ (30′) | 4,8 | 1.439 | ngày 183 | 230 |

Cấu hình đề xuất học **rộng hơn** (nhiều cụm hơn với ít phút hơn). Cấu hình "đủ bước học" đạt "nhớ như in" sớm hơn khoảng 50 ngày cho mỗi cụm. Có thể đổi trong Cài đặt. Đây là giả định lý tưởng để so sánh cấu hình; con số thật sẽ hiện ở trang Thống kê.

## 8. Giờ nhắc (mốc thói quen) & nhắc nhở
- Background chạy `chrome.alarms` mỗi 30 phút để đếm thẻ đến hạn rồi gọi `setBadgeText`.
- **Tối đa 2 giờ nhắc** (báo cáo nghiên cứu 2026-12-02, đề xuất #8): `goldenHours[0]` là **nhắc chính** (mặc định 19:30), `goldenHours[1]` là **nhắc cứu** (mặc định 21:30) — chỉ gửi nếu hôm đó **chưa học gì**.
- Không nhắc nếu đã ôn hết thẻ đến hạn hoặc đạt mục tiêu ngày, hoặc vừa học trong 60 phút qua.
- Giờ nhắc là **mốc thói quen**, không phải giờ "tối ưu cho trí nhớ": không có bằng chứng về giờ chính xác; mỗi thông báo tác động nhỏ và giảm dần khi lặp lại (Yancey & Settles 2020).
- Cài đặt lưu theo luật cũ (3 giờ 07:30/12:30/21:00) được tự chuyển sang mặc định mới; giờ tự chọn thì giữ 2 giờ đầu.

## 9. Cá nhân hoá tham số (sau ≥ 1.000 lượt ôn)
- Xuất `reviewLogs`, chạy bộ tối ưu chính thức của open-spaced-repetition để có bộ w riêng của bạn.
- Chỉ dùng bộ mới nếu **log loss / RMSE trên phần dữ liệu kiểm tra tốt hơn** bộ mặc định. Lưu cả hai để so sánh.
- Cùng lúc, so FSRS-6 với FSRS-7 trên cùng dữ liệu (mục 1.5). Lặp lại sau mỗi khoảng 2.000 lượt ôn.

## 10. Trang Lab: kiểm tra bằng mắt (`app.html#/lab/scheduler`)
1. **Đường cong quên:** vẽ R(t) với S = 1, 7, 30, 180, 365 ngày.
2. **Kịch bản ôn:** chọn chuỗi điểm (ví dụ Good-Good-Good-Again-Good), vẽ khoảng cách các lần ôn cùng S, D sau mỗi lần. Đối chiếu với bảng ở mục 1.4.
3. **So sánh r:** cùng một kịch bản với r = 0.85 / 0.90 / 0.95, ba đường trên một biểu đồ.
4. **Dự báo tải:** số phút ôn 30 ngày tới với dữ liệu thật, kèm đường ngân sách.

## 11. Test bắt buộc (Vitest, cố định `now`, tắt fuzz)
- R(S, S) = 0.9 (sai số < 1e-6) với nhiều giá trị w₂₀.
- I(0.9, S) = S trước khi làm tròn.
- Chuỗi tham chiếu ở mục 1.4 khớp (±1 ngày).
- Với cùng trạng thái: khoảng ôn sau Easy > Good > Hard.
- Again → S giảm, lapses + 1, vào bước học lại.
- Mở khoá: cloze chỉ mở khi S(recognize) ≥ 3; produce chỉ mở khi S(cloze) ≥ 10.
- Gộp kỹ năng: recognize nghỉ khi S(cloze) ≥ 21.
- Luật anh em: hàng đợi không bao giờ có 2 thẻ cùng note trong một ngày.
- Ngày học bắt đầu 4:00: ôn lúc 23:59 và 03:59 thuộc cùng một ngày.
- Nhớ như in: đạt khi S(produce) ≥ 365 và 3 lần gần nhất không có Again.
- Điều tiết: F ≥ B → 0 cụm mới; F ≤ 0.7B → newCap.
