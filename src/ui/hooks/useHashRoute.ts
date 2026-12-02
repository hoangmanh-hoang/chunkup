import { useEffect, useState } from 'react';

/** Router tối giản theo hash (#/lab/data). Đủ cho trang extension, không cần thêm thư viện. */
const read = () => window.location.hash.replace(/^#/, '') || '/';

export function useHashRoute(): string {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
