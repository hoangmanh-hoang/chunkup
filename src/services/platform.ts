// Đang chạy trong extension hay bản điện thoại (PWA)? Bản PWA thay `wxt/browser` bằng pwa/browser-shim.ts có id 'pwa'.
import { browser } from 'wxt/browser';

export const isPwa = (): boolean => browser.runtime.id === 'pwa';
