// Mở app bằng nút "Chia sẻ → ChunkUp" (Android): Chrome gọi ./?title=&text=&url= (share_target
// trong manifest). Chạy TRƯỚC khi app gắn vào trang: cất chữ rồi chuyển sang #/lookup để tra luôn.
import { cleanShared } from '../src/core/lookup/share';

const q = new URLSearchParams(location.search);
if (q.has('text') || q.has('title') || q.has('url')) {
  const shared = cleanShared({ title: q.get('title'), text: q.get('text'), url: q.get('url') });
  if (shared) sessionStorage.setItem('cu-shared', shared); // khoá trùng SHARED_KEY ở LookupPage
  history.replaceState(null, '', `${location.pathname}#/lookup`);
}
