#!/usr/bin/env node
// ============================================================================
// Mô phỏng tải ôn tập của ChunkUp (docs/03 mục 6–7)
//
// Chạy (sau Giai đoạn 1, khi dự án đã cài ts-fsrs):
//     node tools/mo-phong-tai.mjs                    # mặc định: ngân sách 30′, tối đa 10 cụm mới/ngày, 300 ngày
//     node tools/mo-phong-tai.mjs --budget 20 --cap 8 --days 365
//
// Mô hình người học: tại mỗi lượt ôn, "nhớ" với xác suất đúng bằng R mà FSRS dự đoán
// (bước học trong ngày: nhớ 90%). Nhớ → Good, quên → Again. Đây là giả định lý tưởng
// để so sánh các cấu hình với nhau, KHÔNG phải dự báo chính xác cho từng người.
// ============================================================================
import { DefaultScheduler, Rating } from 'ts-fsrs';

const DAY = 86_400_000;
// Đọc tham số dòng lệnh dạng --budget 20 --cap 8
const args = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) args[argv[i].slice(2)] = Number(argv[i + 1]);
}
const BUDGET = args.budget ?? 30; // phút mỗi ngày
const CAP = args.cap ?? 10; // tối đa cụm mới mỗi ngày
const DAYS = args.days ?? 300;
const TOTAL = args.total ?? 2000; // số cụm trong thư viện

// Hai cấu hình để so sánh (docs/03 mục 2.4)
const CONFIGS = {
  'Đề xuất': {
    retention: { recognize: 0.85, cloze: 0.85, produce: 0.9 },
    steps: { recognize: ['1m', '10m'], cloze: [], produce: [] }, // kỹ năng mở khoá sau không cần bước học
    sec: { recognize: 6, cloze: 10, produce: 18 }, // giây/lượt (produce: trộn viết + nói)
  },
  'Đủ bước học, r=0.9': {
    retention: { recognize: 0.9, cloze: 0.9, produce: 0.9 },
    steps: { recognize: ['1m', '10m'], cloze: ['1m', '10m'], produce: ['1m', '10m'] },
    sec: { recognize: 6, cloze: 10, produce: 25 },
  },
};

// Luật thang kỹ năng (docs/03 mục 2)
const UNLOCK_CLOZE = 3,
  UNLOCK_PRODUCE = 10,
  RETIRE_LOWER = 21,
  MASTERY = 365;

// Bộ sinh số ngẫu nhiên cố định hạt giống → chạy lại ra đúng kết quả
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

async function simulate(cfg) {
  const rnd = makeRng(7);
  const sch = {};
  for (const f of ['recognize', 'cloze', 'produce']) {
    // Mỗi kỹ năng một bộ lập lịch: cùng tham số FSRS-6, khác độ nhớ mong muốn & bước học
    sch[f] = await DefaultScheduler({
      version: 'FSRS-6',
      desiredRetention: cfg.retention[f],
      enableShortTerm: true,
      learningSteps: cfg.steps[f],
      relearningSteps: ['10m'],
      enableFuzz: true,
      maximumInterval: 3650,
    });
  }
  const start = new Date('2026-12-01T04:00:00Z').getTime(); // ngày học bắt đầu lúc 4:00
  const notes = [];
  let introduced = 0;
  const days = [];

  const dueFacets = (n, dayEnd) =>
    Object.entries(n.f).filter(([k, c]) => !n.retired[k] && new Date(c.dueAt).getTime() < dayEnd);
  const R = (k, c, t) =>
    c.lastReviewAt ? sch[k].model.forgettingCurve(c, Math.max(0, (t - new Date(c.lastReviewAt)) / DAY)) : 0;

  for (let d = 0; d < DAYS; d++) {
    const dayStart = start + d * DAY,
      dayEnd = dayStart + DAY,
      studyAt = dayStart + 5 * 3600_000;

    // 1) Bộ điều tiết: dự báo phút ôn hôm nay → quyết định số cụm mới
    let forecast = 0;
    for (const n of notes) {
      if (n.mastered) continue;
      const due = dueFacets(n, dayEnd);
      if (due.length) forecast += (1.3 * Math.max(...due.map(([k]) => cfg.sec[k]))) / 60;
    }
    const factor = Math.min(1, Math.max(0, (BUDGET - forecast) / (0.3 * BUDGET)));
    const newToday = Math.min(Math.round(CAP * factor), TOTAL - introduced);
    for (let i = 0; i < newToday; i++, introduced++) {
      notes.push({ f: { recognize: sch.recognize.newCard({ now: new Date(studyAt) }) }, retired: {}, mastered: false });
    }

    // 2) Ôn: mỗi cụm tối đa 1 kỹ năng/ngày (kỹ năng có R thấp nhất), gồm cả bước học trong ngày
    let seconds = 0;
    for (const n of notes) {
      if (n.mastered) continue;
      const due = dueFacets(n, dayEnd);
      if (!due.length) continue;
      due.sort(([ka, ca], [kb, cb]) => R(ka, ca, studyAt) - R(kb, cb, studyAt));
      const k = due[0][0];
      let t = Math.max(new Date(n.f[k].dueAt).getTime(), studyAt);
      for (let guard = 0; guard < 12; guard++) {
        const c = n.f[k];
        const pRecall = c.state === 2 ? R(k, c, t) : 0.9;
        n.f[k] = sch[k].review({ card: c, grade: rnd() < pRecall ? Rating.Good : Rating.Again, now: new Date(t) }).card;
        seconds += cfg.sec[k];
        t = new Date(n.f[k].dueAt).getTime();
        if (t >= dayEnd) break;
      }
      // 3) Mở khoá, gộp kỹ năng, nhớ như in
      if (!n.f.cloze && n.f.recognize.stability >= UNLOCK_CLOZE)
        n.f.cloze = sch.cloze.newCard({ now: new Date(dayEnd) });
      if (n.f.cloze && !n.f.produce && n.f.cloze.stability >= UNLOCK_PRODUCE)
        n.f.produce = sch.produce.newCard({ now: new Date(dayEnd) });
      if (n.f.cloze && n.f.cloze.stability >= RETIRE_LOWER) n.retired.recognize = true;
      if (n.f.produce && n.f.produce.stability >= RETIRE_LOWER) n.retired.cloze = true;
      if (n.f.produce && n.f.produce.stability >= MASTERY) n.mastered = true;
    }
    days.push({ minutes: seconds / 60, newToday, introduced, mastered: notes.filter((n) => n.mastered).length });
  }
  return days;
}

const bar = (v, max, width = 30) => '█'.repeat(Math.round((v / max) * width)).padEnd(width, '·');

console.log(
  `\nMô phỏng ${DAYS} ngày · ngân sách ${BUDGET}′/ngày · tối đa ${CAP} cụm mới/ngày · thư viện ${TOTAL} cụm\n`,
);
for (const [name, cfg] of Object.entries(CONFIGS)) {
  const days = await simulate(cfg);
  const avgMin = days.reduce((a, b) => a + b.minutes, 0) / DAYS;
  const ma7 = days.map(
    (_, i) => days.slice(Math.max(0, i - 6), i + 1).reduce((a, b) => a + b.minutes, 0) / Math.min(7, i + 1),
  );
  const avgNew = days.reduce((a, b) => a + b.newToday, 0) / DAYS;
  const reach = (n) => {
    const i = days.findIndex((x) => x.introduced >= n);
    return i < 0 ? `>${DAYS}` : String(i);
  };
  console.log(`■ ${name}`);
  console.log(
    `  TB ${avgMin.toFixed(0)}′/ngày (đỉnh TB-7-ngày ${Math.max(...ma7).toFixed(0)}′) · cụm mới TB ${avgNew.toFixed(1)}/ngày`,
  );
  console.log(
    `  Đã học sau ${DAYS} ngày: ${days.at(-1).introduced} cụm (300 cụm ở ngày ${reach(300)}, 1000 cụm ở ngày ${reach(1000)}) · nhớ như in: ${days.at(-1).mastered}`,
  );
  for (let m = 0; m * 30 < DAYS; m++) {
    const w = days.slice(m * 30, m * 30 + 30);
    const mins = w.reduce((a, b) => a + b.minutes, 0) / w.length;
    console.log(
      `  Tháng ${String(m + 1).padStart(2)} ${bar(mins, BUDGET * 1.5)} ${mins.toFixed(0).padStart(3)}′  +${w.reduce((a, b) => a + b.newToday, 0)} cụm`,
    );
  }
  console.log('');
}
