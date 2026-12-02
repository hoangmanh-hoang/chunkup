// Gói các lô nháp vào extension lúc build (Vite import.meta.glob). Thêm file vào
// data/library/drafts/ rồi build lại là màn Duyệt dữ liệu thấy ngay.
const modules = import.meta.glob('../../data/library/drafts/*.json', { eager: true, import: 'default' });

export const draftBundle: Record<string, unknown> = Object.fromEntries(
  Object.entries(modules).map(([path, data]) => [path.split('/').pop() ?? path, data]),
);
