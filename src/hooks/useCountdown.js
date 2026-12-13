import { useEffect, useState } from 'react';

/** Seconds left until `until` (ms timestamp). Re-renders each second; 0 when done. */
export function useCountdown(until) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [until]);
  return until ? Math.max(0, Math.ceil((until - now) / 1000)) : 0;
}

/**
 * A counter that ticks every `ms` — pass it as a useApi dep to poll (live kitchen status).
 * It doesn't tick while the page is hidden (phone locked, another tab), so a background
 * page makes no requests; coming back ticks straight away for fresh data.
 */
export function useTicker(ms = 5000) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const tick = () => document.visibilityState === 'visible' && setT((x) => x + 1);
    const id = setInterval(tick, ms);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [ms]);
  return t;
}

export const mmss = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
