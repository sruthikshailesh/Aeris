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
          <div className="text-[84px] font-extralight leading-[0.88] tracking-[-0.045em] text-[#F4F6F7] drop-shadow-[0_12px_36px_rgba(0,0,0,0.45)] sm:text-[112px] xl:text-[128px]">
            <CountUpTemp
              celsius={current.temperature}
              unit={preferences.tempUnit}
              reducedMotion={preferences.reducedMotion}
            />
          </div>
          <div className="mt-3 flex flex-col items-center gap-2">
            <WeatherIcon
              code={current.weatherCode}
              isDay={current.isDay}
              size={40}
              strokeWidth={1.45}
            />
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#AAB5BA]">
              °{preferences.tempUnit}
            </span>
          </div>
        </div>

        {/* High/Low + Feels Like */}
        <div className="space-y-2 pb-2">
          <div className="flex flex-wrap items-center gap-4 text-sm text-[#F4F6F7]">
            {today && (
              <>
                <span className="aeris-tabular inline-flex items-center gap-1 font-light">
                  <ArrowUp size={14} className="text-[#F2B879]" />
                  {formatTemp(today.tempMax, preferences.tempUnit)}
                </span>
                <span className="aeris-tabular inline-flex items-center gap-1 font-light text-[#AAB5BA]">
                  <ArrowDown size={14} className="text-[#82C9E8]" />
                  {formatTemp(today.tempMin, preferences.tempUnit)}
                </span>
              </>
            )}
            <span className="text-[#74848B]">|</span>
            <span className="aeris-tabular font-light text-[#AAB5BA]">
              Feels like{' '}
              <span className="text-[#F4F6F7]">
                {formatTemp(current.apparentTemperature, preferences.tempUnit)}
              </span>
            </span>
          </div>

          <p className="max-w-lg text-[15px] font-light leading-relaxed text-[#E2E8EB]">
            {summary}
          </p>

          <p className="max-w-lg text-xs leading-relaxed text-[#B8C3C8]">
            <span className="font-medium text-[#F4F6F7]">What to wear:</span> {wear}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#B8C3C8]">
            <span className="inline-flex items-center gap-1.5">
              <Droplets size={13} className="text-[#82C9E8]" />
              {current.humidity}% humidity
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Wind size={13} className="text-[#78DCEB]" />
              {formatWind(current.windSpeed, preferences.windUnit)}
            </span>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
