import { useEffect, useState } from 'react';
import { animate } from 'framer-motion';
import type { TempUnit } from '../../types/weather';
import { convertTemp } from '../../utils/units';

interface CountUpTempProps {
  celsius: number;
  unit: TempUnit;
  className?: string;
  reducedMotion?: boolean;
}

export function CountUpTemp({
  celsius,
  unit,
  className = '',
  reducedMotion = false,
}: CountUpTempProps) {
  const target = convertTemp(celsius, unit);
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    if (reducedMotion) {
      setDisplay(target);
      return;
    }
    const controls = animate(display, target, {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, reducedMotion]);

  return (
    <span className={`aeris-tabular ${className}`}>
      {Math.round(display)}°
    </span>
  );
}
