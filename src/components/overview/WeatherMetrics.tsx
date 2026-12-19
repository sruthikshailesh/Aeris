import {
  Compass,
  Droplets,
  Eye,
  Gauge,
  Sun,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react';
import type { UserPreferences, WeatherForecast } from '../../types/weather';
import { computeSunProgress, formatWallTime } from '../../utils/time';
import {
  degreesToCompass,
  formatPressure,
  formatVisibility,
  formatWind,
  getUvCategory,
} from '../../utils/units';
import { GlassCard } from '../ui/GlassCard';

interface WeatherMetricsProps {
  forecast: WeatherForecast;
  preferences: UserPreferences;
}

export function WeatherMetrics({ forecast, preferences }: WeatherMetricsProps) {
  const { current, daily } = forecast;
  const today = daily[0];
  const uv = getUvCategory(current.uvIndex);
  const sunProgress = today
    ? computeSunProgress(current.time, today.sunrise, today.sunset)
    : 0.5;

  // Solar arc dot position
  const angle = Math.PI - sunProgress * Math.PI;
  const sunX = 60 + 44 * Math.cos(angle);
  const sunY = 48 - 36 * Math.sin(angle);

  return (
    <section aria-label="Detailed weather metrics" className="space-y-3">
      <h2 className="px-0.5 text-xs font-medium text-white drop-shadow-[0_1px_8px_rgba(8,24,42,0.35)]">
        Atmospheric details
      </h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {/* Humidity */}
        <GlassCard className="flex flex-col justify-between gap-4 p-5">
          <div className="flex items-center justify-between text-[#AAB5BA]">
            <span className="text-[11px] uppercase tracking-[0.14em]">Humidity</span>
            <Droplets size={16} className="text-[#82C9E8]" strokeWidth={1.65} />
          </div>
          <div>
            <div className="aeris-tabular text-3xl font-extralight text-[#F4F6F7]">
              {current.humidity}
              <span className="ml-0.5 text-lg text-[#AAB5BA]">%</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#82C9E8] to-[#78DCEB]"
                style={{ width: `${Math.min(100, current.humidity)}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-[#74848B]">
              {current.humidity >= 75
                ? 'High atmospheric moisture'
                : current.humidity >= 40
                  ? 'Comfortable balance'
                  : 'Crisp, dry air mass'}
            </p>
          </div>
        </GlassCard>

        {/* Wind Speed */}
        <GlassCard className="flex flex-col justify-between gap-4 p-5">
          <div className="flex items-center justify-between text-[#AAB5BA]">
            <span className="text-[11px] uppercase tracking-[0.14em]">Wind Speed</span>
            <Wind size={16} className="text-[#78DCEB]" strokeWidth={1.65} />
          </div>
          <div>
            <div className="aeris-tabular text-3xl font-extralight text-[#F4F6F7]">
              {formatWind(current.windSpeed, preferences.windUnit).split(' ')[0]}
              <span className="ml-1.5 text-sm font-light text-[#AAB5BA]">
                {preferences.windUnit === 'mph' ? 'mph' : 'km/h'}
              </span>
            </div>
            <p className="mt-3 text-[11px] text-[#AAB5BA]">
              Gusts up to {formatWind(current.windGusts, preferences.windUnit)}
            </p>
            <p className="mt-0.5 text-[11px] text-[#74848B]">
              Cloud cover {current.cloudCover}%
            </p>
          </div>
        </GlassCard>

        {/* Wind Direction Compass */}
        <GlassCard className="flex flex-col justify-between gap-3 p-5">
          <div className="flex items-center justify-between text-[#AAB5BA]">
            <span className="text-[11px] uppercase tracking-[0.14em]">Wind Direction</span>
            <Compass size={16} className="text-[#82C9E8]" strokeWidth={1.65} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-3xl font-extralight text-[#F4F6F7]">
                {degreesToCompass(current.windDirection)}
              </div>
              <div className="aeris-tabular mt-1 text-xs text-[#74848B]">
                {Math.round(current.windDirection)}° bearing
              </div>
            </div>
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.03]">
              <span className="absolute top-1 text-[8px] text-[#74848B]">N</span>
              <span className="absolute bottom-1 text-[8px] text-[#74848B]">S</span>
              <div
                className="h-7 w-0.5 rounded-full bg-gradient-to-t from-transparent via-[#82C9E8] to-[#F2B879] transition-transform duration-500"
                style={{ transform: `rotate(${current.windDirection}deg)` }}
                aria-hidden="true"
              />
              <span className="absolute h-1.5 w-1.5 rounded-full bg-[#F4F6F7]" />
            </div>
          </div>
        </GlassCard>

        {/* UV Index */}
        <GlassCard className="flex flex-col justify-between gap-4 p-5">
          <div className="flex items-center justify-between text-[#AAB5BA]">
            <span className="text-[11px] uppercase tracking-[0.14em]">UV Index</span>
            <Sun size={16} style={{ color: uv.color }} strokeWidth={1.65} />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="aeris-tabular text-3xl font-extralight text-[#F4F6F7]">
                {current.uvIndex.toFixed(1)}
              </span>
              <span className="text-xs font-medium" style={{ color: uv.color }}>
                {uv.label}
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-[#82C9E8] via-[#F2B879] to-[#DF6464]/90 opacity-85">
              <div className="relative h-full w-full">
                <span
                  className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#0B1419] bg-[#F4F6F7]"
                  style={{ left: `${Math.min(100, (current.uvIndex / 11) * 100)}%` }}
                />
              </div>
            </div>
            <p className="mt-2 text-[11px] text-[#74848B]">{uv.advice}</p>
          </div>
        </GlassCard>

        {/* Visibility */}
        <GlassCard className="flex flex-col justify-between gap-4 p-5">
          <div className="flex items-center justify-between text-[#AAB5BA]">
            <span className="text-[11px] uppercase tracking-[0.14em]">Visibility</span>
            <Eye size={16} className="text-[#82C9E8]" strokeWidth={1.65} />
          </div>
          <div>
            <div className="aeris-tabular text-3xl font-extralight text-[#F4F6F7]">
              {formatVisibility(current.visibility, preferences.windUnit)}
            </div>
            <p className="mt-3 text-[11px] text-[#74848B]">
              {current.visibility >= 10000
                ? 'Clear horizontal sightlines'
                : current.visibility >= 4000
                  ? 'Mild haze or light mist'
                  : 'Reduced atmospheric visibility'}
            </p>
          </div>
        </GlassCard>

        {/* Pressure */}
        <GlassCard className="flex flex-col justify-between gap-4 p-5">
          <div className="flex items-center justify-between text-[#AAB5BA]">
            <span className="text-[11px] uppercase tracking-[0.14em]">Pressure</span>
            <Gauge size={16} className="text-[#78DCEB]" strokeWidth={1.65} />
          </div>
          <div>
            <div className="aeris-tabular text-3xl font-extralight text-[#F4F6F7]">
              {Math.round(current.pressure)}
              <span className="ml-1.5 text-sm font-light text-[#AAB5BA]">hPa</span>
            </div>
            <p className="mt-3 text-[11px] text-[#AAB5BA]">
              Surface: {formatPressure(current.surfacePressure)}
            </p>
            <p className="mt-0.5 text-[11px] text-[#74848B]">
              {current.pressure >= 1020
                ? 'High-pressure stability'
                : current.pressure <= 1005
                  ? 'Low-pressure system active'
                  : 'Standard sea-level range'}
            </p>
          </div>
        </GlassCard>

        {/* Sunrise & Sunset Arc */}
        {today && (
          <GlassCard className="flex flex-col justify-between gap-3 p-5 sm:col-span-2">
            <div className="flex items-center justify-between text-[#AAB5BA]">
              <span className="text-[11px] uppercase tracking-[0.14em]">
                Sunrise & Sunset
              </span>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1 text-[#F2B879]">
                  <Sunrise size={13} />
                  {formatWallTime(today.sunrise, preferences.timeFormat)}
                </span>
                <span className="inline-flex items-center gap-1 text-[#82C9E8]">
                  <Sunset size={13} />
                  {formatWallTime(today.sunset, preferences.timeFormat)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <svg viewBox="0 0 120 56" className="h-14 w-32 shrink-0" aria-hidden="true">
                <path
                  d="M 16 48 A 44 36 0 0 1 104 48"
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
                <line
                  x1="6"
                  x2="114"
                  y1="48"
                  y2="48"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1"
                />
                {sunProgress > 0 && sunProgress < 1 && (
                  <>
                    <circle
                      cx={sunX}
                      cy={sunY}
                      r="7"
                      fill="rgba(242,184,121,0.22)"
                    />
                    <circle cx={sunX} cy={sunY} r="3.4" fill="#F2B879" />
                  </>
                )}
              </svg>
              <div className="space-y-1 text-xs text-[#AAB5BA]">
                <div className="text-[#F4F6F7]">
                  {sunProgress > 0 && sunProgress < 1
                    ? `${Math.round(sunProgress * 100)}% through daylight`
                    : sunProgress === 0
                      ? 'Before sunrise'
                      : 'Past sunset'}
                </div>
                <p className="text-[11px] text-[#74848B]">
                  All solar times shown in {forecast.timezone.replace(/_/g, ' ')}.
                </p>
              </div>
            </div>
          </GlassCard>
        )}
      </div>
    </section>
  );
}
