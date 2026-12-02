// Linh vật đang chọn, dùng chung cho mọi chỗ trong app: đổi ở một nơi thì mọi nơi đổi theo ngay.
import { useEffect, useState } from 'react';
import { uiPrefsService } from '../data/sessionService';
import type { MascotKind } from './components/Mascot';

let current: MascotKind | null = null;
const listeners = new Set<(k: MascotKind) => void>();

export function useMascot(): [MascotKind, (k: MascotKind) => void] {
  const [kind, setKind] = useState<MascotKind>(current ?? 'owl');
  useEffect(() => {
    listeners.add(setKind);
    if (!current)
      uiPrefsService.mascot().then(
        (k) => {
          current = k;
          for (const l of listeners) l(k);
        },
        () => {},
      );
    return () => {
      listeners.delete(setKind);
    };
  }, []);
  const choose = (k: MascotKind) => {
    current = k;
    for (const l of listeners) l(k);
    void uiPrefsService.setMascot(k, new Date());
  };
  return [kind, choose];
}
