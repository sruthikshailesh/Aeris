import { useEffect, useState } from 'react';
import type { TimeFormat } from '../types/weather';
import { formatLocalDateTime } from '../utils/time';

export function useLocalClock(timezone: string, timeFormat: TimeFormat) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  return formatLocalDateTime(now, timezone, timeFormat);
}
