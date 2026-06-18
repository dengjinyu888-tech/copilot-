import { useEffect, useState } from 'react';

// 响应式断点 hook —— 用于"手机/桌面呈现差异较大"的组件（如拜访日历）
export function useIsDesktop(minWidth = 1024) {
  const query = `(min-width:${minWidth}px)`;
  const [match, setMatch] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const fn = (e) => setMatch(e.matches);
    mq.addEventListener('change', fn);
    setMatch(mq.matches);
    return () => mq.removeEventListener('change', fn);
  }, [query]);
  return match;
}
