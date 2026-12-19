export type WeatherIconKey =
  | 'sun'
  | 'moon'
  | 'cloud-sun'
  | 'cloud-moon'
  | 'cloud'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

export interface WeatherMeta {
  label: string;
  shortLabel: string;
  icon: WeatherIconKey;
  tone: 'clear' | 'rain' | 'neutral';
  /** Subtle accent shift per condition while staying WCAG AA in both themes */
  accentLight: string;
  accentDark: string;
}

const WMO_MAP: Record<number, { label: string; shortLabel: string; icon: WeatherIconKey; tone: WeatherMeta['tone'] }> = {
  0: { label: 'Clear', shortLabel: 'Clear', icon: 'sun', tone: 'clear' },
  1: { label: 'Mostly clear', shortLabel: 'Clear', icon: 'cloud-sun', tone: 'clear' },
  2: { label: 'Partly cloudy', shortLabel: 'Partly cloudy', icon: 'cloud-sun', tone: 'neutral' },
  3: { label: 'Overcast', shortLabel: 'Overcast', icon: 'cloud', tone: 'neutral' },
  45: { label: 'Fog', shortLabel: 'Fog', icon: 'fog', tone: 'neutral' },
  48: { label: 'Freezing fog', shortLabel: 'Fog', icon: 'fog', tone: 'neutral' },
  51: { label: 'Light drizzle', shortLabel: 'Drizzle', icon: 'drizzle', tone: 'rain' },
  53: { label: 'Drizzle', shortLabel: 'Drizzle', icon: 'drizzle', tone: 'rain' },
  55: { label: 'Heavy drizzle', shortLabel: 'Drizzle', icon: 'drizzle', tone: 'rain' },
  56: { label: 'Freezing drizzle', shortLabel: 'Ice drizzle', icon: 'snow', tone: 'rain' },
  57: { label: 'Heavy freezing drizzle', shortLabel: 'Ice drizzle', icon: 'snow', tone: 'rain' },
  61: { label: 'Light rain', shortLabel: 'Light rain', icon: 'rain', tone: 'rain' },
  63: { label: 'Rain', shortLabel: 'Rain', icon: 'rain', tone: 'rain' },
  65: { label: 'Heavy rain', shortLabel: 'Heavy rain', icon: 'rain', tone: 'rain' },
  66: { label: 'Freezing rain', shortLabel: 'Freezing rain', icon: 'snow', tone: 'rain' },
  67: { label: 'Heavy freezing rain', shortLabel: 'Freezing rain', icon: 'snow', tone: 'rain' },
  71: { label: 'Light snow', shortLabel: 'Light snow', icon: 'snow', tone: 'rain' },
  73: { label: 'Snow', shortLabel: 'Snow', icon: 'snow', tone: 'rain' },
  75: { label: 'Heavy snow', shortLabel: 'Heavy snow', icon: 'snow', tone: 'rain' },
  77: { label: 'Snow grains', shortLabel: 'Snow', icon: 'snow', tone: 'rain' },
  80: { label: 'Light showers', shortLabel: 'Showers', icon: 'rain', tone: 'rain' },
  81: { label: 'Showers', shortLabel: 'Showers', icon: 'rain', tone: 'rain' },
  82: { label: 'Heavy showers', shortLabel: 'Heavy showers', icon: 'rain', tone: 'rain' },
  85: { label: 'Snow showers', shortLabel: 'Snow showers', icon: 'snow', tone: 'rain' },
  86: { label: 'Heavy snow showers', shortLabel: 'Heavy snow', icon: 'snow', tone: 'rain' },
  95: { label: 'Thunderstorm', shortLabel: 'Storm', icon: 'storm', tone: 'rain' },
  96: { label: 'Thunderstorm with hail', shortLabel: 'Hail storm', icon: 'storm', tone: 'rain' },
  99: { label: 'Severe thunderstorm', shortLabel: 'Severe storm', icon: 'storm', tone: 'rain' },
};

const TONE_ACCENTS: Record<WeatherMeta['tone'], { light: string; dark: string }> = {
  clear: { light: '#A65400', dark: '#E2A45A' },
  rain: { light: '#0B65A3', dark: '#63A8DC' },
  neutral: { light: '#1D5E96', dark: '#72A8D8' },
};

export function getWeatherMeta(code: number, isDay = true): WeatherMeta {
  const entry = WMO_MAP[code] ?? WMO_MAP[3];

  let icon: WeatherIconKey = entry.icon;
  if (!isDay) {
    if (icon === 'sun') icon = 'moon';
    else if (icon === 'cloud-sun') icon = 'cloud-moon';
  }

  const accents = TONE_ACCENTS[entry.tone];
  return {
    label: entry.label,
    shortLabel: entry.shortLabel,
    icon,
    tone: entry.tone,
    accentLight: accents.light,
    accentDark: accents.dark,
  };
}
