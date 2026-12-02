import { align, PASS_SCORE, score, words } from '../../../src/core/shadow';
import { AlignView } from '../../../src/ui/shadow/AlignView';
import { ShadowPractice } from '../../../src/ui/shadow/ShadowPractice';
import { Waveform } from '../../../src/ui/shadow/Waveform';
import { vi } from '../../../src/ui/strings.vi';

const t = vi.shadow;

// 3 câu mẫu tự viết, mỗi câu 3 cách đọc giả lập (docs/08 GĐ 9 "Kiểm tra")
const SAMPLES = [
  {
    chunked: 'We need to | make some adjustments | to the schedule.',
    right: 'we need to make some adjustments to the schedule',
    missing: 'we need to make adjustment to the schedule',
    wrong: 'we need to take some adjustments to the schedule',
  },
  {
    chunked: 'She decided to | carry out | a full review.',
    right: 'she decided to carry out a full review',
    missing: 'she decided carry out review',
    wrong: 'she divided to carry on a full view',
  },
  {
    chunked: 'Could you | take care of | my plants | while I am away?',
    right: 'could you take care of my plants while i am away',
    missing: 'could you take care my plants while away',
    wrong: 'could you take car of my plans while i was away',
  },
];

/** Sóng giả: mỗi từ một "cụm năng lượng", từ thiếu thì im lặng — đủ để nhìn bố cục dạng sóng */
function fakePeaks(text: string, ref: string): number[] {
  const said = new Set(words(text));
  return words(ref).flatMap((w, i) => {
    const on = said.has(w);
    return Array.from({ length: 6 }, (_, k) =>
      on ? 0.3 + 0.6 * Math.sin(((k + 1) / 7) * Math.PI) * (0.6 + (0.4 * ((i * 7) % 5)) / 5) : 0.02,
    );
  });
}

export function LabShadow() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 p-6">
      <a href="#/" className="text-sm text-muted underline">
        ← {vi.appName}
      </a>
      <h1 className="text-2xl font-bold">{t.labTitle}</h1>
      <p className="text-muted">{t.labIntro}</p>
      {SAMPLES.map((s) => {
        const ref = s.chunked.replaceAll('|', ' ').replace(/\s+/g, ' ');
        return (
          <section key={s.chunked} className="card flex flex-col gap-3" data-testid="lab-sample">
            <h2 className="font-semibold">{ref}</h2>
            <table className="w-full text-sm">
              <tbody>
                {(['right', 'missing', 'wrong'] as const).map((k) => {
                  const ops = align(ref, s[k]);
                  const sc = score(ops);
                  return (
                    <tr key={k} className="border-t border-line align-top" data-testid={`lab-${k}`}>
                      <td className="w-28 py-2 font-semibold">{t.reading[k]}</td>
                      <td className="py-2">
                        <AlignView ops={ops} />
                        <p className="text-xs text-muted">“{s[k]}”</p>
                        <Waveform peaks={fakePeaks(s[k], ref)} compare={fakePeaks(ref, ref)} />
                      </td>
                      <td
                        className={`w-16 py-2 text-right text-xl font-bold ${sc >= PASS_SCORE ? 'text-primary' : 'text-sun'}`}
                        data-testid="lab-score"
                      >
                        {sc}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        );
      })}
      <p className="text-xs text-muted">{t.legend}</p>
      <section className="card flex flex-col gap-3">
        <h2 className="font-semibold">{t.labLive}</h2>
        <ShadowPractice chunked={SAMPLES[0]?.chunked ?? ''} />
      </section>
    </div>
  );
}
