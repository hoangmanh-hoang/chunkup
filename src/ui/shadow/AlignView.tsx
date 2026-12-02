import type { Op } from '../../core/shadow';
import { vi } from '../strings.vi';

/** Câu mẫu tô màu theo kết quả so khớp (docs/05 mục 6) */
export function AlignView({ ops }: { ops: readonly Op[] }) {
  return (
    <p className="flex flex-wrap gap-y-1 leading-7" data-testid="align-view">
      {ops.map((o, i) => {
        const k = `${i}-${o.kind}`;
        if (o.kind === 'ok')
          return (
            <span key={k} className="mr-1 rounded bg-green-100 px-1 text-green-800" data-kind="ok">
              {o.ref}
            </span>
          );
        if (o.kind === 'near')
          return (
            <span
              key={k}
              className="mr-1 rounded bg-amber-100 px-1 text-amber-800"
              data-kind="near"
              title={vi.youSaid(o.hyp ?? '')}
            >
              {o.ref} <small>({o.hyp})</small>
            </span>
          );
        if (o.kind === 'sub')
          return (
            <span key={k} className="mr-1 rounded bg-red-100 px-1 text-red-700" data-kind="sub">
              <s>{o.ref}</s> <small>→ {o.hyp}</small>
            </span>
          );
        if (o.kind === 'miss')
          return (
            <span key={k} className="mr-1 px-1 text-gray-400 line-through" data-kind="miss">
              {o.ref}
            </span>
          );
        return (
          <span key={k} className="mr-1 px-1 text-xs italic text-gray-500" data-kind="extra">
            +{o.hyp}
          </span>
        );
      })}
    </p>
  );
}
