import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import { getWeatherMeta } from '../../utils/weatherCodes';

interface WeatherIconProps {
  code: number;
  isDay?: boolean;
  size?: number;
  className?: string;
  useAccent?: boolean;
}

/**
 * Single consistent Lucide icon set strictly matched to WMO weather codes and day/night.
 */
export function WeatherIcon({
  code,
  isDay = true,
  size = 20,
  className = '',
  useAccent = false,
}: WeatherIconProps) {
  const meta = getWeatherMeta(code, isDay);

  const colorClass = useAccent && meta.tone !== 'neutral' ? 'text-accent' : 'text-ink-secondary';
  const props = {
    size,
    strokeWidth: 1.75,
    className: `shrink-0 ${colorClass} ${className}`,
    'aria-hidden': true as const,
  };

  switch (meta.icon) {
    case 'sun':
      return <Sun {...props} />;
    case 'moon':
      return <Moon {...props} />;
    case 'cloud-sun':
      return <CloudSun {...props} />;
    case 'cloud-moon':
      return <CloudMoon {...props} />;
    case 'fog':
      return <CloudFog {...props} />;
    case 'drizzle':
      return <CloudDrizzle {...props} />;
    case 'rain':
      return <CloudRain {...props} />;
    case 'snow':
      return <CloudSnow {...props} />;
    case 'storm':
      return <CloudLightning {...props} />;
    case 'cloud':
    default:
      return <Cloud {...props} />;
  }
}
