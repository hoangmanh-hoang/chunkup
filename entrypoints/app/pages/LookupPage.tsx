import { useState } from 'react';
import { isPwa } from '../../../src/services/platform';
import { QuickLookup } from '../../../src/ui/lookup/QuickLookup';
import { vi } from '../../../src/ui/strings.vi';

/** Chữ được chia sẻ sang từ app khác (pwa/main.tsx cất vào sessionStorage) — lấy một lần rồi xoá */
export const SHARED_KEY = 'cu-shared';
function takeShared(): string {
  const s = sessionStorage.getItem(SHARED_KEY) ?? '';
  sessionStorage.removeItem(SHARED_KEY);
  return s;
}

// Trang "Tra nhanh": bản web không chèn được bong bóng vào trang khác như extension,
// nên tra bằng cách dán chữ hoặc chia sẻ từ app khác (Android).
export function LookupPage() {
  const t = vi.lookupPage;
  const [shared] = useState(takeShared);
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 px-5 py-7">
      <a href="#/" className="text-sm text-muted hover:text-ink">
        {t.back}
      </a>
      <p className="text-sm text-muted">{t.intro}</p>
      <QuickLookup key={shared} initial={shared} />
      {isPwa() && (
        <section className="card flex flex-col gap-2 text-sm">
          <h2 className="font-semibold">{t.shareTitle}</h2>
          <p>{t.shareSteps}</p>
          <p className="text-muted">{t.iosNote}</p>
          <p className="text-muted">{t.keyHint}</p>
        </section>
      )}
    </div>
  );
}
