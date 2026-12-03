// Chữ được chia sẻ sang bản web (Android share target). Mỗi app gửi một kiểu: Chrome gửi
// `"đoạn bôi đen"\nhttps://link`, app khác để chữ trong title hoặc lẫn link — lọc về đúng phần chữ.
const URL_RE = /\bhttps?:\/\/\S+/gi;

export function cleanShared(p: { title?: string | null; text?: string | null; url?: string | null }): string {
  const pick = (s: string | null | undefined) =>
    (s ?? '')
      .replace(URL_RE, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      // bỏ ngoặc kép bao ngoài mà Chrome thêm vào đoạn bôi đen
      .replace(/^["“”'‘’]+|["“”'‘’]+$/g, '')
      .trim();
  return pick(p.text) || pick(p.title);
}
