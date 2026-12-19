import {
  Droplets,
  Eye,
  Gauge,
  Sun,
  Sunrise,
  Wind,
} from 'lucide-react';
import type { UserPreferences, WeatherForecast } from '../../types/weather';
import { formatWallTime } from '../../utils/time';
import {
  degreesToCompass,
  formatPressure,
  formatVisibility,
  formatWind,
  getUvCategory,
} from '../../utils/units';

interface WeatherMetricsProps {
  forecast: WeatherForecast;
  preferences: UserPreferences;
}

export function WeatherMetrics({ forecast, preferences }: WeatherMetricsProps) {
  const { current, daily } = forecast;
  const today = daily[0];
  const uv = getUvCategory(current.uvIndex);

  const items = [
    {
      label: 'Wind',
      icon: Wind,
      value: `${formatWind(current.windSpeed, preferences.windUnit)} ${degreesToCompass(current.windDirection)}`,
      detail: `Gusts up to ${formatWind(current.windGusts, preferences.windUnit)}`,
    },
    {
      label: 'UV index',
      icon: Sun,
      value: `${current.uvIndex.toFixed(1)} · ${uv.label}`,
      detail: uv.advice,
    },
    {
      label: 'Sunrise & sunset',
      icon: Sunrise,
      value: today
        ? `${formatWallTime(today.sunrise, preferences.timeFormat)} / ${formatWallTime(today.sunset, preferences.timeFormat)}`
        : '—',
      detail: `Local time (${forecast.timezone.replace(/_/g, ' ')})`,
    },
    {
      label: 'Humidity',
      icon: Droplets,
      value: `${current.humidity}%`,
      detail: `Cloud cover ${current.cloudCover}%`,
    },
    {
      label: 'Visibility',
      icon: Eye,
      value: formatVisibility(current.visibility, preferences.windUnit),
      detail: current.visibility >= 10000 ? 'Clear sightlines' : 'Reduced visibility',
    },
    {
      label: 'Pressure',
      icon: Gauge,
      value: formatPressure(current.pressure),
      detail: `Surface ${formatPressure(current.surfacePressure)}`,
    },
  ];

  return (
    <section className="space-y-3" aria-labelledby="details-heading">
      <h2 id="details-heading" className="text-sm font-semibold text-ink">
        Details
      </h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-lg border border-line bg-surface p-4"
            >
              <div className="flex items-center justify-between text-xs text-ink-secondary">
                <span>{item.label}</span>
                <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="tabular mt-2 text-lg font-medium text-ink">
                {item.value}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                {item.detail}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
