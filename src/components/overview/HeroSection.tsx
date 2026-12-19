import { AlertTriangle, Shirt } from 'lucide-react';
import type { AlertsResponse, UserPreferences, WeatherForecast } from '../../types/weather';
import { buildPlainSummary, buildWearAdvice } from '../../utils/summary';
import { formatTemp } from '../../utils/units';
import { getWeatherMeta } from '../../utils/weatherCodes';
import { WeatherIcon } from '../ui/WeatherIcon';

interface HeroSectionProps {
  forecast: WeatherForecast;
  preferences: UserPreferences;
  alerts: AlertsResponse | null;
  onOpenAlerts: () => void;
}

export function HeroSection({ forecast, preferences, alerts, onOpenAlerts }: HeroSectionProps) {
  const { current, daily } = forecast;
  const meta = getWeatherMeta(current.weatherCode, current.isDay);
  const today = daily[0];
  const summary = buildPlainSummary(
    forecast,
    preferences.tempUnit,
    preferences.windUnit,
    preferences.timeFormat
  );
  const wearAdvice = buildWearAdvice(forecast, preferences.tempUnit);
  const activeAlerts = alerts?.supported ? alerts.alerts : [];

  return (
    <section className="space-y-5 border-b border-line pb-7" aria-label="Current conditions">
      {/* Real active official alert callout (only when verified live alert exists) */}
      {activeAlerts.length > 0 && (
        <button
          type="button"
          onClick={onOpenAlerts}
          className="flex w-full items-center justify-between gap-3 rounded-md border border-[var(--warn)]/40 bg-[var(--warn-soft)] px-3.5 py-2.5 text-left text-sm text-[var(--warn)] transition hover:opacity-90"
        >
          <span className="flex items-center gap-2 font-medium">
            <AlertTriangle size={16} className="shrink-0" />
            {activeAlerts[0].event}
            {activeAlerts.length > 1 ? ` (+${activeAlerts.length - 1} more)` : ''}
          </span>
          <span className="shrink-0 text-xs underline underline-offset-2">View alert</span>
        </button>
      )}

      {/* Dominant temperature readout */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-3">
          <span className="tabular text-[68px] font-light leading-none tracking-tight text-ink sm:text-[88px]">
            {formatTemp(current.temperature, preferences.tempUnit)}
          </span>
          <WeatherIcon
            code={current.weatherCode}
            isDay={current.isDay}
            size={36}
            useAccent
          />
        </div>

        <div className="space-y-1 text-sm text-ink-secondary">
          <div className="font-medium text-ink">{meta.label}</div>
          <div className="tabular">
            Feels like <span className="font-medium text-ink">{formatTemp(current.apparentTemperature, preferences.tempUnit)}</span>
          </div>
          {today && (
            <div className="tabular">
              High <span className="font-medium text-ink">{formatTemp(today.tempMax, preferences.tempUnit)}</span>
              <span className="mx-2 text-line-strong">/</span>
              Low <span className="font-medium text-ink">{formatTemp(today.tempMin, preferences.tempUnit)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Plain-language forecast summary */}
      <p className="max-w-2xl text-base leading-relaxed text-ink">{summary}</p>

      {/* Practical "What to wear" guidance */}
      <div className="flex items-start gap-2.5 rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm text-ink-secondary">
        <Shirt size={16} className="mt-0.5 shrink-0 text-accent" strokeWidth={1.75} />
        <p className="leading-relaxed">
          <span className="font-medium text-ink">What to wear:</span> {wearAdvice}
        </p>
      </div>
    </section>
  );
}
