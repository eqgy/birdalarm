import { useEffect, useState } from 'react';

import { isAfterDark } from '@/data/sun';

/** Whether the sun is down, checked again every few minutes so the page dims at sunset. */
export function useAfterDark(region?: string) {
  const [dark, setDark] = useState(() => isAfterDark(new Date(), region));
  useEffect(() => {
    const check = () => setDark(isAfterDark(new Date(), region));
    check();
    const timer = setInterval(check, 5 * 60_000);
    return () => clearInterval(timer);
  }, [region]);
  return dark;
}
