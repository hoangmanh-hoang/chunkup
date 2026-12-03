# Bản điện thoại (PWA) và đồng bộ qua OneDrive — GĐ 11d

## Đăng lên GitHub Pages (làm một lần)
1. Tạo repo trên GitHub (để **Private** cũng được nếu tài khoản có Pages cho repo riêng; nếu không thì Public — repo không chứa dữ liệu học của bạn).
2. `git remote add origin <url>` rồi `git push -u origin main`.
3. Trên GitHub: Settings → Pages → Source: **GitHub Actions**. Workflow `pages` tự build và đăng.
4. Trên điện thoại mở `https://<tên>.github.io/<repo>/` bằng Chrome → menu ⋮ → **Thêm vào màn hình chính**.

Dữ liệu bản điện thoại nằm trong IndexedDB của trình duyệt điện thoại, không gửi lên đâu cả.

## Đồng bộ
- **Máy tính (Edge):** Cài đặt → Dữ liệu → Đồng bộ → chọn thư mục `OneDrive\ChunkUp` → bấm **🔄 Đồng bộ ngay**. App đọc `chunkup-sync-phone.json`, gộp, rồi ghi `chunkup-sync-pc.json`.
- **Điện thoại:** mở file `chunkup-sync-pc.json` (từ app OneDrive) bằng nút "Chọn file máy tính" → gộp. Sau khi học, bấm "Gửi dữ liệu điện thoại" → chọn OneDrive, lưu vào thư mục ChunkUp với tên `chunkup-sync-phone.json`.
- Gộp theo nguyên tắc docs/02 §7: lấy lịch sử ôn của cả hai máy, xếp theo thời gian, tính lại FSRS. Học trên hai máy xen kẽ không mất lượt ôn nào.

## Tra từ ở bản web
- Trang **🔎 Tra nhanh** (`#/lookup`): dán chữ vào ô → bong bóng giống extension (nghĩa, phát âm, gợi ý cụm, lưu sổ tay). Tra chạy ngay trong trang (`pwa/backend.ts`, cùng code với background của extension).
- **Android:** sau khi Thêm vào màn hình chính, bôi đen chữ ở app bất kỳ → **Chia sẻ → ChunkUp** (share_target trong `manifest.webmanifest`; `pwa/share.ts` lọc ngoặc kép/link rồi mở `#/lookup`).
- iPhone không cho web app nhận chia sẻ: sao chép rồi dán.
- Nghĩa tiếng Việt cho chữ ngoài thư viện: mặc định dịch miễn phí (Google Dịch, dự phòng MyMemory), không cần key. Muốn dùng Azure thì nhập key ở Cài đặt › Dữ liệu (lưu riêng trên máy đó).

## Hạn chế
- Bản điện thoại không có: bong bóng ngay trên trang web khác, trình xem PDF, nhắc học (chỉ extension mới có).
