import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Droplets, Wind } from 'lucide-react';
import type { UserPreferences, WeatherForecast } from '../../types/weather';
import { buildPlainSummary, buildWearAdvice } from '../../utils/summary';
import { formatTemp, formatWind } from '../../utils/units';
import { getWeatherMeta } from '../../utils/weatherCodes';
import { CountUpTemp } from '../ui/CountUpTemp';
import { WeatherIcon } from '../ui/WeatherIcon';

interface HeroSectionProps {
  forecast: WeatherForecast;
  preferences: UserPreferences;
}

export function HeroSection({ forecast, preferences }: HeroSectionProps) {
  const { current, daily } = forecast;
  const meta = getWeatherMeta(current.weatherCode, current.isDay);
  const today = daily[0];
  const summary = buildPlainSummary(
    forecast,
    preferences.tempUnit,
    preferences.windUnit,
    preferences.timeFormat
  );
  const wear = buildWearAdvice(forecast, preferences.tempUnit);

  return (
    <motion.section
      initial={preferences.reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col justify-between gap-6 py-2 sm:py-4"
      aria-label="Current weather overview"
    >
      {/* Subtle Live Tag */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs text-[#D6DFE3]">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: meta.accent, boxShadow: `0 0 8px ${meta.accent}` }}
          />
          {meta.label}
        </span>
      </div>

      {/* Main Oversized Temperature Readout */}
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <div className="flex items-start gap-4">
          <div className="text-[84px] font-extralight leading-[0.88] tracking-[-0.045em] text-white drop-shadow-[0_6px_28px_rgba(8,24,42,0.42)] sm:text-[112px] xl:text-[128px]">
            <CountUpTemp
              celsius={current.temperature}
              unit={preferences.tempUnit}
              reducedMotion={preferences.reducedMotion}
            />
          </div>
          <div className="mt-3 flex flex-col items-center gap-2 drop-shadow-[0_2px_10px_rgba(8,24,42,0.35)]">
            <WeatherIcon
              code={current.weatherCode}
              isDay={current.isDay}
              size={40}
              strokeWidth={1.45}
            />
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#E6EEF2]">
              °{preferences.tempUnit}
            </span>
          </div>
        </div>

        {/* High/Low + Feels Like */}
        <div className="space-y-2.5 pb-2 drop-shadow-[0_2px_12px_rgba(8,24,42,0.38)]">
          <div className="flex flex-wrap items-center gap-4 text-sm text-white">
            {today && (
              <>
                <span className="aeris-tabular inline-flex items-center gap-1 font-normal">
                  <ArrowUp size={14} className="text-[#F5C584]" />
                  {formatTemp(today.tempMax, preferences.tempUnit)}
                </span>
                <span className="aeris-tabular inline-flex items-center gap-1 font-normal text-[#DCE8EF]">
                  <ArrowDown size={14} className="text-[#9FD6EE]" />
                  {formatTemp(today.tempMin, preferences.tempUnit)}
                </span>
              </>
            )}
            <span className="text-white/40">|</span>
            <span className="aeris-tabular font-light text-[#E2ECF2]">
              Feels like{' '}
              <span className="font-normal text-white">
                {formatTemp(current.apparentTemperature, preferences.tempUnit)}
              </span>
            </span>
          </div>

          <p className="max-w-lg text-[15px] font-normal leading-relaxed text-white/95">
            {summary}
          </p>

          <p className="max-w-lg text-xs leading-relaxed text-[#E2ECF2]/90">
            <span className="font-medium text-white">What to wear:</span> {wear}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-0.5 text-xs text-[#E2ECF2]">
            <span className="inline-flex items-center gap-1.5">
              <Droplets size={13} className="text-[#9FD6EE]" />
              {current.humidity}% humidity
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Wind size={13} className="text-[#98E2F0]" />
              {formatWind(current.windSpeed, preferences.windUnit)}
            </span>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
