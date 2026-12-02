// Mô phỏng tải ôn tập cho trang Lab (docs/03 mục 7, 10.4).
// Chạy qua ĐÚNG các mảnh thật: buildDailyQueue, SchedulerPort, planLadder — khác tools/mo-phong-tai.mjs
// (bản độc lập dùng để chọn cấu hình). Người học giả định: nhớ với xác suất đúng bằng R dự đoán.
import { buildDailyQueue, type QueueCard } from '../queue';
import type { Rating, Schedulers } from '../scheduler';
import { planLadder } from '../scheduler/ladder';
import type { Facet, FsrsCard, Settings } from '../types';

const DAY = 86_400_000;
/** Xác suất nhớ ở bước học trong ngày (giống tools/mo-phong-tai.mjs) */
const P_LEARNING = 0.9;

export interface SimDay {
  day: number;
  minutes: number;
  reviews: number;
  newCount: number;
  learned: number;
  mastered: number;
}

interface SimNote {
  id: string;
  cards: Map<Facet, { mem: FsrsCard; retired: boolean }>;
  produceRatings: Rating[];
}

export interface SimOptions {
  days: number;
  /** Nửa đêm giờ máy của ngày đầu; mỗi ngày học lúc 9:00 */
  start: Date;
  settings: Pick<Settings, 'dailyBudgetMin' | 'newCap' | 'dayStartsAtHour' | 'retireOnMastery' | 'recheckBelowR'>;
  schedulers: Schedulers;
  msPerReview: Record<Facet, number>;
  librarySize: number;
  /** Hạt giống số ngẫu nhiên: cùng hạt → cùng kết quả */
  seed?: number;
}

export function simulateLoad(o: SimOptions): SimDay[] {
  let s = (o.seed ?? 7) >>> 0;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const notes = new Map<string, SimNote>();
  let introduced = 0;
  const out: SimDay[] = [];

  for (let d = 0; d < o.days; d++) {
    const now = new Date(o.start.getFullYear(), o.start.getMonth(), o.start.getDate() + d, 9);
    const cards: QueueCard[] = [];
    for (const n of notes.values()) {
      for (const [facet, c] of n.cards) {
        if (!c.retired)
          cards.push({ cardId: `${n.id}:${facet}`, noteId: n.id, facet, mem: c.mem, topics: [], origin: 'library' });
      }
    }
    const candidates = Array.from({ length: Math.min(o.settings.newCap, o.librarySize - introduced) }, (_, i) => ({
      libraryId: `L${introduced + i}`,
      topics: [],
    }));
    const q = buildDailyQueue({
      now,
      settings: o.settings,
      cards,
      retrievability: (f, mem, at) => o.schedulers[f].retrievability(mem, at),
      msPerReview: o.msPerReview,
      libraryCandidates: candidates,
    });

    let ms = 0;
    let reviews = 0;
    let newCount = 0;
    const review = (note: SimNote, facet: Facet, startAt: Date) => {
      const sch = o.schedulers[facet];
      let t = startAt;
      // Ôn tiếp các bước học trong ngày (thẻ sai quay lại sau 10 phút...) cho tới khi sang ngày khác
      for (let guard = 0; guard < 12; guard++) {
        const c = note.cards.get(facet);
        if (!c) return;
        const p = c.mem.state === 2 ? sch.retrievability(c.mem, t) : P_LEARNING;
        const rating: Rating = rnd() < p ? 3 : 1;
        c.mem = sch.review(c.mem, rating, t).card;
        if (facet === 'produce') note.produceRatings.push(rating);
        ms += o.msPerReview[facet];
        reviews++;
        if (c.mem.dueAt >= q.day.end) break;
        t = new Date(Math.max(c.mem.dueAt.getTime(), t.getTime() + 60_000));
      }
      const produce = note.cards.get('produce');
      const plan = planLadder({
        cards: [...note.cards].map(([f, c]) => ({ facet: f, mem: c.mem, retired: c.retired })),
        produceRatings: note.produceRatings,
        settings: o.settings,
        produceR: produce ? o.schedulers.produce.retrievability(produce.mem, t) : 0,
      });
      for (const f of plan.unlock) note.cards.set(f, { mem: o.schedulers[f].newCard(t), retired: false });
      for (const f of plan.retire) {
        const c = note.cards.get(f);
        if (c) c.retired = true;
      }
      for (const f of plan.unretire) {
        const c = note.cards.get(f);
        if (c) c.retired = false;
      }
    };

    for (const item of q.items) {
      if (item.kind === 'new-library') {
        const note: SimNote = { id: item.libraryId, cards: new Map(), produceRatings: [] };
        note.cards.set('recognize', { mem: o.schedulers.recognize.newCard(now), retired: false });
        notes.set(note.id, note);
        introduced++;
        newCount++;
        review(note, 'recognize', now);
      } else {
        const note = notes.get(item.noteId);
        if (note) review(note, item.facet, now);
      }
    }
    // Thẻ mới tạo do mở khoá hôm nay có hạn ngay → được ôn từ hôm sau (luật anh em)
    let mastered = 0;
    for (const n of notes.values()) if ([...n.cards.values()].every((c) => c.retired)) mastered++;
    out.push({ day: d, minutes: ms / 60_000, reviews, newCount, learned: introduced, mastered });
  }
  return out;
}

export { DAY as SIM_DAY_MS };

/** Dự báo số phút ôn mỗi ngày từ thẻ thật (chỉ tính lần đến hạn kế tiếp của mỗi thẻ) */
export function forecastFromCards(
  cards: readonly { facet: Facet; mem: Pick<FsrsCard, 'dueAt' | 'reps'> }[],
  dayStarts: readonly Date[],
  msPerReview: Record<Facet, number>,
): number[] {
  const out = dayStarts.map(() => 0);
  for (const c of cards) {
    if (c.mem.reps === 0) continue;
    // Thẻ quá hạn dồn vào ngày đầu
    let i = dayStarts.findIndex((d, k) => {
      const next = dayStarts[k + 1];
      return next === undefined ? c.mem.dueAt < new Date(d.getTime() + DAY) : c.mem.dueAt < next;
    });
    if (i < 0) continue;
    if (c.mem.dueAt < (dayStarts[0] ?? c.mem.dueAt)) i = 0;
    out[i] = (out[i] ?? 0) + msPerReview[c.facet] / 60_000;
  }
  return out;
}

/** "GGGAG" / "3331" → điểm; chữ: A=Again, H=Hard, G=Good, E=Easy */
export function parseScenario(text: string): Rating[] {
  const map: Record<string, Rating> = { A: 1, H: 2, G: 3, E: 4, '1': 1, '2': 2, '3': 3, '4': 4 };
  return [...text.toUpperCase()].flatMap((ch) => (map[ch] ? [map[ch]] : []));
}
