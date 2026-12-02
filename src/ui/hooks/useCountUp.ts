// Số chạy từ giá trị cũ lên giá trị mới (dễ chịu hơn số nhảy bụp); tắt khi người dùng chọn giảm chuyển động.
import { useEffect, useRef, useState } from 'react';

export function useCountUp(target: number, ms = 900): number {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(target);
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      // easeOutExpo: chạy nhanh rồi đậu nhẹ vào số cuối
      const v = a + (target - a) * (p === 1 ? 1 : 1 - 2 ** (-10 * p));
      setShown(Math.round(v));
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return shown;
}
