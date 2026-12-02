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

## Hạn chế
- Bản điện thoại không có: tra từ trên web, trình xem PDF, nhắc học (chỉ extension mới có).
