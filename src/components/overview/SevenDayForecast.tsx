import { ChevronDown, ChevronUp, Droplets } from 'lucide-react';
import { useState } from 'react';
import type { UserPreferences, WeatherForecast } from '../../types/weather';
import { formatIsoDateLabel, formatWallTime } from '../../utils/time';
import {
  degreesToCompass,
  formatTemp,
  formatWind,
  getUvCategory,
  roundTemp,
} from '../../utils/units';
import { getWeatherMeta } from '../../utils/weatherCodes';
import { WeatherIcon } from '../ui/WeatherIcon';

interface SevenDayForecastProps {
  forecast: WeatherForecast;
  preferences: UserPreferences;
}

export function SevenDayForecast({ forecast, preferences }: SevenDayForecastProps) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const days = forecast.daily;

  if (days.length === 0) return null;

  // Compute week overall min & max from the exact same rounded values displayed beside each bar
  const weekLow = Math.min(...days.map((d) => roundTemp(d.tempMin, preferences.tempUnit)));
  const weekHigh = Math.max(...days.map((d) => roundTemp(d.tempMax, preferences.tempUnit)));
  const span = Math.max(1, weekHigh - weekLow);

  const currentRounded = roundTemp(forecast.current.temperature, preferences.tempUnit);

  return (
    <section className="space-y-3" aria-labelledby="seven-day-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="seven-day-heading" className="text-sm font-semibold text-ink">
          7-day forecast
        </h2>
        <div className="flex flex-wrap items-center gap-4 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-4 rounded-full bg-accent" aria-hidden="true" />
            Daily low–high
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full border border-surface bg-ink" aria-hidden="true" />
            Current
          </span>
          <span className="tabular font-mono">
            Week: {weekLow}° to {weekHigh}°{preferences.tempUnit}
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        {/* Column legend */}
        <div className="grid grid-cols-[64px_28px_48px_1fr_20px] items-center gap-2 border-b border-line px-3.5 py-2 text-xs text-ink-secondary sm:grid-cols-[96px_32px_64px_1fr_24px] sm:gap-3">
          <span>Day</span>
          <span className="sr-only">Condition</span>
          <span className="text-right">Precip</span>
          <div className="flex items-center justify-between px-1">
            <span>Low</span>
            <span className="hidden sm:inline">Daily range</span>
            <span>High</span>
          </div>
          <span className="sr-only">Details</span>
        </div>

        <ul className="divide-y divide-line">
          {days.map((day, idx) => {
            const isToday = idx === 0;
            const isExpanded = expandedIdx === idx;
            const low = roundTemp(day.tempMin, preferences.tempUnit);
            const high = roundTemp(day.tempMax, preferences.tempUnit);
            const leftPct = ((low - weekLow) / span) * 100;
            const widthPct = Math.max(4, ((high - low) / span) * 100);
            const currentPct = isToday
              ? Math.max(0, Math.min(100, ((currentRounded - weekLow) / span) * 100))
              : null;
            const rainLikely = day.precipitationProbabilityMax > 30;
            const meta = getWeatherMeta(day.weatherCode, true);
            const uv = getUvCategory(day.uvIndexMax);

            return (
              <li key={day.date}>
                <button
                  type="button"
                  onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                  aria-expanded={isExpanded}
                  className="grid w-full grid-cols-[64px_28px_48px_1fr_20px] items-center gap-2 px-3.5 py-3 text-left transition hover:bg-surface-hover sm:grid-cols-[96px_32px_64px_1fr_24px] sm:gap-3"
                >
                  <div className="min-w-0">
                    <div className={`text-sm ${isToday ? 'font-semibold text-ink' : 'font-medium text-ink'}`}>
                      {isToday ? 'Today' : formatIsoDateLabel(day.date, 'weekday')}
                    </div>
                    <div className="hidden text-xs text-ink-secondary sm:block">
                      {formatIsoDateLabel(day.date, 'short')}
                    </div>
                  </div>

                  <div className="flex justify-center" title={meta.label}>
                    <WeatherIcon code={day.weatherCode} isDay size={18} useAccent={rainLikely} />
                  </div>

                  <div
                    className={`tabular flex items-center justify-end gap-0.5 font-mono text-xs ${
                      rainLikely ? 'font-medium text-accent' : 'text-ink-secondary'
                    }`}
                  >
                    <Droplets size={11} aria-hidden="true" />
                    <span>{day.precipitationProbabilityMax}%</span>
                  </div>

                  {/* Temperature Range Bar */}
                  <div className="flex items-center gap-2 sm:gap-3">
                    <span className="tabular w-8 text-right font-mono text-xs text-ink-secondary">
                      {low}°
                    </span>
                    <div
                      className="relative h-2 flex-1 rounded-full bg-[var(--bar-track)]"
                      aria-label={`Low ${low} degrees, high ${high} degrees`}
                    >
                      <div
                        className="absolute inset-y-0 rounded-full bg-accent"
                        style={{
                          left: `${leftPct}%`,
                          width: `${Math.min(100 - leftPct, widthPct)}%`,
                        }}
                      />
                      {currentPct !== null && (
                        <span
                          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-ink"
                          style={{ left: `${currentPct}%` }}
                          title={`Current: ${currentRounded}°`}
                        />
                      )}
                    </div>
                    <span className="tabular w-8 font-mono text-xs font-medium text-ink">
                      {high}°
                    </span>
                  </div>

                  <span className="flex justify-center text-ink-secondary">
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </span>
                </button>

                {isExpanded && (
                  <div className="grid grid-cols-2 gap-4 border-t border-line bg-bg px-4 py-3.5 text-xs sm:grid-cols-4">
                    <div>
                      <div className="text-ink-secondary">Condition</div>
                      <div className="mt-0.5 font-medium text-ink">{meta.label}</div>
                      <div className="tabular mt-0.5 text-ink-secondary">
                        Feels {formatTemp(day.apparentTempMin, preferences.tempUnit)} to{' '}
                        {formatTemp(day.apparentTempMax, preferences.tempUnit)}
                      </div>
                    </div>
                    <div>
                      <div className="text-ink-secondary">Precipitation</div>
                      <div className="tabular mt-0.5 font-medium text-ink">
                        {day.precipitationProbabilityMax}% · {day.precipitationSum.toFixed(1)} mm
                      </div>
                    </div>
                    <div>
                      <div className="text-ink-secondary">Wind</div>
                      <div className="tabular mt-0.5 font-medium text-ink">
                        {formatWind(day.windSpeedMax, preferences.windUnit)}{' '}
                        {degreesToCompass(day.windDirectionDominant)}
                      </div>
                      <div className="tabular mt-0.5 text-ink-secondary">
                        Gusts {formatWind(day.windGustsMax, preferences.windUnit)}
                      </div>
                    </div>
                    <div>
                      <div className="text-ink-secondary">Sun & UV</div>
                      <div className="tabular mt-0.5 font-medium text-ink">
                        {formatWallTime(day.sunrise, preferences.timeFormat)} –{' '}
                        {formatWallTime(day.sunset, preferences.timeFormat)}
                      </div>
                      <div className="mt-0.5 text-ink-secondary">
                        Max UV {day.uvIndexMax.toFixed(1)} ({uv.label})
                      </div>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
