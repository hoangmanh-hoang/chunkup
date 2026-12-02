// Lưu kết quả nhại theo: mỗi câu giữ điểm + bản ghi gần nhất; tổng âm thanh > 50 MB thì bỏ âm thanh
// của câu cũ nhất trước (giữ điểm). Không đổi điểm FSRS (nhại là luyện, không phải kiểm tra — docs/05 mục 6).
import { AUDIO_CAP_BYTES, pickAudioToDrop, sentenceKey } from '../core/shadow';
import type { ChunkUpDB, ShadowRow } from './db';

export interface AttemptInput {
  sentence: string;
  score: number;
  transcript: string;
  audio: Blob | null;
}

export const makeShadowing = (db: ChunkUpDB, cap = AUDIO_CAP_BYTES) => ({
  async get(sentence: string): Promise<ShadowRow | undefined> {
    return db.shadowing.where('sentenceKey').equals(sentenceKey(sentence)).first();
  },

  async saveAttempt(input: AttemptInput, now: Date): Promise<{ row: ShadowRow; dropped: number }> {
    const at = now.toISOString();
    const key = sentenceKey(input.sentence);
    return db.transaction('rw', db.shadowing, async () => {
      const old = await db.shadowing.where('sentenceKey').equals(key).first();
      const row: ShadowRow = {
        id: old?.id ?? crypto.randomUUID(),
        sentenceKey: key,
        sentence: input.sentence,
        lastScore: input.score,
        bestScore: Math.max(old?.bestScore ?? 0, input.score),
        attempts: (old?.attempts ?? 0) + 1,
        transcript: input.transcript,
        // Bản mới thay bản cũ: chỉ giữ bản ghi gần nhất
        audio: input.audio,
        audioBytes: input.audio?.size ?? 0,
        createdAt: old?.createdAt ?? at,
        updatedAt: at,
      };
      await db.shadowing.put(row);
      const all = await db.shadowing.toArray();
      const drop = pickAudioToDrop(all, cap, row.id);
      for (const id of drop) await db.shadowing.update(id, { audio: null, audioBytes: 0 });
      return { row, dropped: drop.length };
    });
  },

  /** Cho mục Dung lượng (GĐ 10) */
  async usage() {
    const all = await db.shadowing.toArray();
    return { sentences: all.length, audioBytes: all.reduce((n, r) => n + r.audioBytes, 0) };
  },

  /** Nút "dọn bản ghi âm": giữ điểm, bỏ hết âm thanh */
  async clearAudio(): Promise<number> {
    return db.shadowing.filter((r) => r.audioBytes > 0).modify({ audio: null, audioBytes: 0 });
  },
});
