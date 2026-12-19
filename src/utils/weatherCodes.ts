import type { WeatherConditionKey } from '../types/weather';

export interface WeatherMeta {
  label: string;
  shortLabel: string;
  description: string;
  icon:
    | 'sun'
    | 'moon'
    | 'partly-cloudy-day'
    | 'partly-cloudy-night'
    | 'cloud'
    | 'fog'
    | 'drizzle'
    | 'rain'
    | 'heavy-rain'
    | 'snow'
    | 'sleet'
    | 'storm';
  background: WeatherConditionKey;
  accent: string;
}

const WMO_MAP: Record<number, { label: string; shortLabel: string; description: string; icon: WeatherMeta['icon']; bg: WeatherConditionKey; accent: string }> = {
  0: { label: 'Clear Sky', shortLabel: 'Clear', description: 'Unobstructed sky with crisp visibility and calm light.', icon: 'sun', bg: 'sunny', accent: '#F2B879' },
  1: { label: 'Mainly Clear', shortLabel: 'Fair', description: 'Mostly open skies with occasional wispy high clouds.', icon: 'partly-cloudy-day', bg: 'sunny', accent: '#F2B879' },
  2: { label: 'Partly Cloudy', shortLabel: 'Partly Cloudy', description: 'Scattered clouds filtering light across an open horizon.', icon: 'partly-cloudy-day', bg: 'partly-cloudy', accent: '#F2B879' },
  3: { label: 'Overcast', shortLabel: 'Overcast', description: 'Evenly layered cloud cover creating soft diffused light.', icon: 'cloud', bg: 'cloudy', accent: '#82C9E8' },
  45: { label: 'Fog', shortLabel: 'Foggy', description: 'Low-lying atmospheric mist reducing distant visibility.', icon: 'fog', bg: 'cloudy', accent: '#AAB5BA' },
  48: { label: 'Depositing Rime Fog', shortLabel: 'Rime Fog', description: 'Dense freezing fog shrouding surfaces in fine frost.', icon: 'fog', bg: 'snow', accent: '#82C9E8' },
  51: { label: 'Light Drizzle', shortLabel: 'Drizzle', description: 'Fine, gentle mist falling lightly from low clouds.', icon: 'drizzle', bg: 'rainy', accent: '#82C9E8' },
  53: { label: 'Moderate Drizzle', shortLabel: 'Drizzle', description: 'Steady fine drizzle dampening streets and glass.', icon: 'drizzle', bg: 'rainy', accent: '#82C9E8' },
  55: { label: 'Dense Drizzle', shortLabel: 'Dense Drizzle', description: 'Persistent misty rainfall under heavy slate clouds.', icon: 'drizzle', bg: 'rainy', accent: '#78DCEB' },
  56: { label: 'Light Freezing Drizzle', shortLabel: 'Freezing Drizzle', description: 'Cold drizzle that may glaze exposed surfaces.', icon: 'sleet', bg: 'snow', accent: '#78DCEB' },
  57: { label: 'Dense Freezing Drizzle', shortLabel: 'Freezing Drizzle', description: 'Heavy cold drizzle with icy surface risk.', icon: 'sleet', bg: 'snow', accent: '#78DCEB' },
  61: { label: 'Slight Rain', shortLabel: 'Light Rain', description: 'Passing light showers brushing through the region.', icon: 'rain', bg: 'rainy', accent: '#82C9E8' },
  63: { label: 'Moderate Rain', shortLabel: 'Rain', description: 'Steady rainfall moving beneath deep blue-grey clouds.', icon: 'rain', bg: 'rainy', accent: '#78DCEB' },
  65: { label: 'Heavy Rain', shortLabel: 'Heavy Rain', description: 'Sustained downpour reducing visibility across the area.', icon: 'heavy-rain', bg: 'rainy', accent: '#78DCEB' },
  66: { label: 'Light Freezing Rain', shortLabel: 'Freezing Rain', description: 'Sub-freezing rain capable of creating slick roads.', icon: 'sleet', bg: 'snow', accent: '#78DCEB' },
  67: { label: 'Heavy Freezing Rain', shortLabel: 'Freezing Rain', description: 'Intense freezing rain; travel cautiously.', icon: 'sleet', bg: 'snow', accent: '#78DCEB' },
  71: { label: 'Slight Snowfall', shortLabel: 'Light Snow', description: 'Soft snow flurries drifting under pale winter skies.', icon: 'snow', bg: 'snow', accent: '#82C9E8' },
  73: { label: 'Moderate Snowfall', shortLabel: 'Snow', description: 'Steady snowfall quietly layering the landscape.', icon: 'snow', bg: 'snow', accent: '#82C9E8' },
  75: { label: 'Heavy Snowfall', shortLabel: 'Heavy Snow', description: 'Thick, continuous snowfall lowering visibility.', icon: 'snow', bg: 'snow', accent: '#78DCEB' },
  77: { label: 'Snow Grains', shortLabel: 'Snow Grains', description: 'Fine ice pellets falling softly from overcast air.', icon: 'snow', bg: 'snow', accent: '#82C9E8' },
  80: { label: 'Light Rain Showers', shortLabel: 'Showers', description: 'Brief, scattered showers passing between cloud breaks.', icon: 'rain', bg: 'rainy', accent: '#82C9E8' },
  81: { label: 'Moderate Rain Showers', shortLabel: 'Showers', description: 'Intermittent waves of cool rain moving overhead.', icon: 'rain', bg: 'rainy', accent: '#78DCEB' },
  82: { label: 'Violent Rain Showers', shortLabel: 'Heavy Showers', description: 'Sharp bursts of intense rainfall with gusty shifts.', icon: 'heavy-rain', bg: 'thunderstorm', accent: '#78DCEB' },
  85: { label: 'Light Snow Showers', shortLabel: 'Snow Showers', description: 'Passing bursts of brisk flurries across cold air.', icon: 'snow', bg: 'snow', accent: '#82C9E8' },
  86: { label: 'Heavy Snow Showers', shortLabel: 'Heavy Snow', description: 'Squally snowfall reducing clarity briefly.', icon: 'snow', bg: 'snow', accent: '#78DCEB' },
  95: { label: 'Thunderstorm', shortLabel: 'Storm', description: 'Active convective storm cells with electrical activity.', icon: 'storm', bg: 'thunderstorm', accent: '#78DCEB' },
  96: { label: 'Thunderstorm with Hail', shortLabel: 'Hail Storm', description: 'Severe storm cells accompanied by light hail.', icon: 'storm', bg: 'thunderstorm', accent: '#78DCEB' },
  99: { label: 'Severe Thunderstorm with Hail', shortLabel: 'Severe Storm', description: 'Intense electrical storm with potentially heavy hail.', icon: 'storm', bg: 'thunderstorm', accent: '#F2B879' },
};

export function getWeatherMeta(code: number, isDay = true): WeatherMeta {
  const base = WMO_MAP[code] ?? WMO_MAP[3];

  // Respect night-time atmospheric transitions for clear / calm conditions
  if (!isDay) {
    if (base.icon === 'sun') {
      return {
        ...base,
        label: 'Clear Night',
        shortLabel: 'Clear',
        description: 'Calm, open night sky with crisp starlight above low air.',
        icon: 'moon',
        background: 'night',
        accent: '#82C9E8',
      };
    }
    if (base.icon === 'partly-cloudy-day') {
      return {
        ...base,
        description: 'Drifting nocturnal clouds passing softly across a deep sky.',
        icon: 'partly-cloudy-night',
        background: 'night',
        accent: '#82C9E8',
      };
    }
    if (base.bg === 'cloudy' || base.bg === 'partly-cloudy' || base.bg === 'sunny') {
      return {
        ...base,
        background: 'night',
      };
    }
  }

  return {
    label: base.label,
    shortLabel: base.shortLabel,
    description: base.description,
    icon: base.icon,
    background: base.bg,
    accent: base.accent,
  };
}
