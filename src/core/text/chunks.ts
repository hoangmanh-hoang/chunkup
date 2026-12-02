// Tách/ghép câu theo cụm — dùng cho "đọc chậm theo cụm" (docs/06 mục 3) và nhại theo (docs/05 mục 6).
// Quy ước dữ liệu: trường `chunked` chia cụm bằng " | ", ví dụ:
//   "The manager | allows staff | to listen to music."
// Logic thuần: không dùng API trình duyệt → test được bằng Vitest.

/** Tách câu đã chia cụm thành mảng cụm (bỏ khoảng trắng thừa và cụm rỗng). */
export function splitChunks(chunked: string): string[] {
  return chunked
    .split('|')
    .map((part) => part.trim().replace(/\s+/g, ' '))
    .filter((part) => part.length > 0);
}

/** Ghép mảng cụm lại thành câu thường (dùng để kiểm tra `chunked` khớp `en`). */
export function joinChunks(chunks: readonly string[]): string {
  return chunks.join(' ');
}

/** Kiểm tra câu chia cụm có đúng là câu gốc không (bỏ " | " phải ra đúng câu en). */
export function chunkedMatchesSentence(chunked: string, sentence: string): boolean {
  const normalize = (s: string) => s.trim().replace(/\s+/g, ' ');
  return normalize(joinChunks(splitChunks(chunked))) === normalize(sentence);
}
