// Ngôn ngữ học hiện tại, dạng biến thuần (không phụ thuộc trình duyệt) để tầng dữ liệu đọc được.
// src/ui/lang.ts đặt giá trị khi khởi động trang.
import type { Lang } from '../core/lang';

let lang: Lang = 'vi';
export const getLang = (): Lang => lang;
export const setLangState = (l: Lang): void => {
  lang = l;
};
