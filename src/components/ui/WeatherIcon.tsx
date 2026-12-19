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
  strokeWidth?: number;
}

export function WeatherIcon({
  code,
  isDay = true,
  size = 22,
  className = '',
  strokeWidth = 1.65,
}: WeatherIconProps) {
  const meta = getWeatherMeta(code, isDay);

  const props = {
    size,
    strokeWidth,
    className: `shrink-0 ${className}`,
    style: { color: meta.accent },
    'aria-hidden': true as const,
  };

  switch (meta.icon) {
    case 'sun':
      return <Sun {...props} />;
    case 'moon':
      return <Moon {...props} />;
    case 'partly-cloudy-day':
      return <CloudSun {...props} />;
    case 'partly-cloudy-night':
      return <CloudMoon {...props} />;
    case 'fog':
      return <CloudFog {...props} />;
    case 'drizzle':
      return <CloudDrizzle {...props} />;
    case 'rain':
    case 'heavy-rain':
      return <CloudRain {...props} />;
    case 'snow':
    case 'sleet':
      return <CloudSnow {...props} />;
    case 'storm':
      return <CloudLightning {...props} />;
    case 'cloud':
    default:
      return <Cloud {...props} />;
  }
}
