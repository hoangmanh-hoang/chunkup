# 07 — Giao diện sáng & động lực học

## 1. Phong cách
Sáng, tươi, bo tròn, nhiều khoảng thở. Mỗi màn hình **chỉ có một việc chính**. Chữ to, dễ đọc.

### Bảng màu (design tokens: `src/ui/theme.ts` + Tailwind)
| Token | Màu | Dùng cho |
|---|---|---|
| `bg` | `#FFFBF5` (kem) | nền |
| `surface` | `#FFFFFF` | thẻ |
| `primary` | `#10B981` (xanh ngọc) | nút chính, trả lời đúng |
| `sun` | `#F59E0B` (vàng nắng) | streak, XP, giờ vàng |
| `sky` | `#38BDF8` | nghe, âm thanh |
| `grape` | `#8B5CF6` | cấp độ, "nhớ như in" |
| `coral` | `#F43F5E` | trả lời sai (dùng tiết chế) |
| `ink` | `#1F2937` | chữ chính |
| `muted` | `#6B7280` | chữ phụ |

- **Font:** Be Vietnam Pro (Google Fonts, giấy phép OFL, hiển thị tiếng Việt đẹp). Tải về `public/fonts`, không gọi CDN.
- Bo góc 16–24 px, đổ bóng mềm, nút chính cao ≥ 48 px.

## 2. Linh vật
Tự thiết kế một linh vật riêng, ví dụ một chú cú nhỏ tên "Chunky" ôm cuốn sổ, vẽ bằng SVG đơn giản. **Không dùng hình ảnh của Mochi** hay app khác. Có 3 biểu cảm: vui (trả lời đúng), ngạc nhiên (sai nhẹ), ăn mừng (lên cấp).

## 3. Các màn hình

### 3.1 Hôm nay (trang chủ app)
```
┌──────────────────────────────────────────────────────────┐
│  🦉 Chào buổi tối!                    🔥 12 ngày   ⭐ 340 XP │
│                                                          │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐      │
│  │ ⏰ Đến hạn    │ │ 🌱 Cụm mới    │ │ 🌟 Nhớ như in │      │
│  │      24      │ │   7 (tự chỉnh) │ │      57      │      │
│  └──────────────┘ └──────────────┘ └──────────────┘      │
│                                                          │
│          [   ▶  Bắt đầu học  (≈ 18 phút)   ]              │
│                                                          │
│  Vườn trí nhớ:  🌱 86  🌿 120  🪴 95  🌳 60  🌸 31  🌟 57     │
│  ▁▂▃▅▆▇ lượt ôn 14 ngày        Tỉ lệ nhớ thực tế: 88%       │
└──────────────────────────────────────────────────────────┘
```

### 3.2 Thẻ ôn tập (ví dụ thẻ Điền cụm)
```
┌──────────────────────────────────────────────────────────┐
│  ●●●●●●●○○○○○  7/24                      Điền cụm · B1     │
│                                                          │
│   "The new policy ________ employees ___ work from home   │
│    on Fridays."                               🔊   🐢      │
│                                                          │
│   Nghĩa: cho phép ai làm gì                               │
│   ┌────────────────────────────────────────────────┐     │
│   │ allows ... to                                  │     │
│   └────────────────────────────────────────────────┘     │
│   [ Kiểm tra ⏎ ]         [ 💡 Gợi ý ]       [ Chưa nhớ ]  │
└──────────────────────────────────────────────────────────┘
```
Sau khi kiểm tra, thẻ lật (hiệu ứng) và hiện: câu đầy đủ (đọc theo cụm), 1–2 câu biến đổi (phủ định/bị động), nút 🎙 nhại theo, và nút "Thực ra mình đúng" nếu app chấm sai.

### 3.3 Chi tiết cụm (4 tầng)
Các tab: **Từ · Cụm · Cấu trúc · Biến đổi · Dễ nhầm · Lỗi hay gặp · Câu của tôi**. Mỗi câu có 🔊 và 🎙.

### 3.4 Sổ tay
Danh sách cụm đã lưu. Lọc theo cấp, chủ đề, nguồn (web / nhập tay / thư viện); có tìm kiếm. Mỗi dòng có biểu tượng cây theo cấp và link về trang gốc.

### 3.5 Thống kê
Lịch nhiệt số lượt ôn, tỉ lệ nhớ thực tế so với mục tiêu, dự báo phút ôn 30 ngày (có đường ngân sách), phân bố cấp độ.

### 3.6 Cài đặt
Giọng đọc (nghe thử), chế độ đọc (chậm / nối âm bản xứ), ngân sách phút/ngày, số cụm mới tối đa, độ nhớ mong muốn từng kỹ năng, giờ vàng, âm thanh, nguồn dịch + API key, sao lưu/khôi phục.

## 4. Vườn trí nhớ (động lực chính)
Mỗi cụm là một cái cây, lớn dần theo cấp (doc 03 mục 4): 🌱 → 🌿 → 🪴 → 🌳 → 🌸 → 🌟. Lên cấp thì cây "nảy" (animation) kèm âm thanh. Đạt "nhớ như in" thì cây ra hoa vàng và bay vào **vườn thành tựu**.

## 5. Động lực lành mạnh
- **Streak (chuỗi ngày)** có 2 "ngày nghỉ phép" mỗi tháng, để không vỡ chuỗi khi ốm hay bận.
- **Mục tiêu ngày:** hoàn thành thẻ đến hạn và cụm mới thì vòng tròn đầy, kèm confetti.
- **XP:** **+10 cho mọi lượt ôn**, không phụ thuộc điểm (báo cáo nghiên cứu 2026-12-02, đề xuất #1). Thưởng theo điểm làm giảm động lực (Deci và cộng sự, d = −0,88) và khiến người học muốn tự chấm dễ cho mình — làm hỏng lịch ôn. App thưởng việc **đã ôn**, không thưởng điểm cao.
- Không phạt, không dọa mất streak, **tối đa 2 thông báo mỗi ngày** (docs/03 mục 8).

## 6. Phím tắt
| Phím | Việc |
|---|---|
| `Space` | lật thẻ / phát lại |
| `Enter` | kiểm tra |
| `1`–`4` | tự đánh giá (khi app hỏi) |
| `R` / `S` | nghe lại / nghe chậm |
| `M` | ghi âm nhại theo |
| `H` | gợi ý |
| `Esc` | thoát phiên (tiến độ được lưu) |

Đang gõ trong ô trả lời (thẻ Điền cụm, Tự viết) thì chữ cái là để gõ, nên dùng `Alt+H` / `Alt+R` / `Alt+S` (chốt 2026-12-02).

## 7. Trợ năng
Độ tương phản chữ ≥ 4.5:1; cỡ chữ chỉnh được 100–150%; tuỳ chọn giảm hiệu ứng chuyển động; mọi nút dùng được bằng bàn phím.
