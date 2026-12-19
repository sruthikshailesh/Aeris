import { AnimatePresence, motion } from 'framer-motion';
import {
  Droplets,
  Sunrise,
  Sunset,
  Thermometer,
  Wind,
} from 'lucide-react';
import { useMemo, useState } from 'react';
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
import { GlassCard } from '../ui/GlassCard';
import { WeatherIcon } from '../ui/WeatherIcon';

interface SevenDayForecastProps {
  forecast: WeatherForecast;
  preferences: UserPreferences;
}

type CurveMode = 'temperature' | 'precipitation';

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export function SevenDayForecast({ forecast, preferences }: SevenDayForecastProps) {
  const [mode, setMode] = useState<CurveMode>('temperature');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const days = forecast.daily;
  const activeIdx = Math.min(selectedIdx, Math.max(0, days.length - 1));
  const selectedDay = days[activeIdx];
  const selectedMeta = selectedDay ? getWeatherMeta(selectedDay.weatherCode, true) : null;
  const uvCat = selectedDay ? getUvCategory(selectedDay.uvIndexMax) : null;

  // SVG chart geometry
  const W = 700;
  const H = 165;
  const padX = 44;
  const padTop = 34;
  const padBottom = 28;

  const chart = useMemo(() => {
    if (days.length === 0) return null;
    const stepX = days.length > 1 ? (W - padX * 2) / (days.length - 1) : 0;

    if (mode === 'temperature') {
      const highs = days.map((d) => roundTemp(d.tempMax, preferences.tempUnit));
      const lows = days.map((d) => roundTemp(d.tempMin, preferences.tempUnit));
      const maxVal = Math.max(...highs);
      const minVal = Math.min(...lows);
      const range = Math.max(4, maxVal - minVal);
      const yFor = (val: number) =>
        padTop + ((maxVal - val) / range) * (H - padTop - padBottom);

      const highPts = highs.map((v, i) => ({ x: padX + i * stepX, y: yFor(v), val: v }));
      const lowPts = lows.map((v, i) => ({ x: padX + i * stepX, y: yFor(v), val: v }));
      const lineHigh = buildSmoothPath(highPts);
      const lineLow = buildSmoothPath(lowPts);
      const areaHigh = `${lineHigh} L ${highPts[highPts.length - 1].x} ${H - padBottom} L ${highPts[0].x} ${H - padBottom} Z`;
      return { highPts, lowPts, lineHigh, lineLow, areaHigh, maxVal, minVal };
    }

    // Precipitation probability mode
    const probs = days.map((d) => d.precipitationProbabilityMax);
    const yFor = (val: number) =>
      padTop + ((100 - val) / 100) * (H - padTop - padBottom);
    const highPts = probs.map((v, i) => ({ x: padX + i * stepX, y: yFor(v), val: v }));
    const lineHigh = buildSmoothPath(highPts);
    const areaHigh = `${lineHigh} L ${highPts[highPts.length - 1].x} ${H - padBottom} L ${highPts[0].x} ${H - padBottom} Z`;
    return { highPts, lowPts: [], lineHigh, lineLow: '', areaHigh, maxVal: 100, minVal: 0 };
  }, [days, mode, preferences.tempUnit]);

  const tooltipIdx = hoveredIdx !== null ? hoveredIdx : null;

  return (
    <GlassCard className="p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xs font-medium text-[#D6DFE3]">
            7-day forecast
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-[#B8C3C8]">
            {mode === 'temperature' ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-4 rounded-full bg-[#F2B879]" aria-hidden="true" />
                  Daily high (solid, °{preferences.tempUnit})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-0 w-4 border-t border-dashed border-[#82C9E8]" aria-hidden="true" />
                  Daily low (dashed, °{preferences.tempUnit})
                </span>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 rounded-full bg-[#82C9E8]" aria-hidden="true" />
                Max precipitation probability (%)
              </span>
            )}
          </div>
        </div>

        {/* Display Mode Toggle */}
        <div className="flex rounded-xl border border-white/10 bg-white/[0.04] p-1 text-xs">
          <button
            type="button"
            onClick={() => setMode('temperature')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
              mode === 'temperature'
                ? 'bg-white/[0.14] text-[#F4F6F7]'
                : 'text-[#74848B] hover:text-[#AAB5BA]'
            }`}
          >
            <Thermometer size={12} />
            Temperature
          </button>
          <button
            type="button"
            onClick={() => setMode('precipitation')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
              mode === 'precipitation'
                ? 'bg-white/[0.14] text-[#82C9E8]'
                : 'text-[#74848B] hover:text-[#AAB5BA]'
            }`}
          >
            <Droplets size={12} />
            Precipitation
          </button>
        </div>
      </div>

      {/* Smooth Minimal SVG Curve */}
      {chart && (
        <div className="aeris-scroll overflow-x-auto">
          <div className="min-w-[540px]">
            <div className="relative">
              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="h-[168px] w-full overflow-visible"
                role="img"
                aria-label={`7-day ${mode} curve`}
              >
                <defs>
                  <linearGradient id="aeris-curve-stroke" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={mode === 'temperature' ? '#F2B879' : '#82C9E8'} />
                    <stop offset="55%" stopColor={mode === 'temperature' ? '#82C9E8' : '#78DCEB'} />
                    <stop offset="100%" stopColor={mode === 'temperature' ? '#78DCEB' : '#82C9E8'} />
                  </linearGradient>
                  <linearGradient id="aeris-curve-area" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop
                      offset="0%"
                      stopColor={mode === 'temperature' ? '#F2B879' : '#82C9E8'}
                      stopOpacity="0.22"
                    />
                    <stop offset="100%" stopColor="#0B1419" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Horizontal faint guide lines with labeled values */}
                {[
                  { y: padTop, val: chart.maxVal },
                  { y: (padTop + H - padBottom) / 2, val: Math.round((chart.maxVal + chart.minVal) / 2) },
                  { y: H - padBottom, val: chart.minVal },
                ].map((row, i) => (
                  <g key={i}>
                    <line
                      x1={padX}
                      x2={W - padX}
                      y1={row.y}
                      y2={row.y}
                      stroke="rgba(255,255,255,0.08)"
                      strokeDasharray="3 5"
                    />
                    <text
                      x={padX - 10}
                      y={row.y + 3.5}
                      textAnchor="end"
                      fill="#9FB0B8"
                      fontSize="10"
                    >
                      {mode === 'temperature' ? `${row.val}°` : `${row.val}%`}
                    </text>
                  </g>
                ))}

                {/* Active vertical hairline */}
                {chart.highPts[activeIdx] && (
                  <line
                    x1={chart.highPts[activeIdx].x}
                    x2={chart.highPts[activeIdx].x}
                    y1={padTop - 8}
                    y2={H - padBottom}
                    stroke="rgba(255,255,255,0.16)"
                    strokeDasharray="2 4"
                  />
                )}

                {/* Area fill */}
                <path d={chart.areaHigh} fill="url(#aeris-curve-area)" />

                {/* Low curve in temperature mode */}
                {mode === 'temperature' && chart.lineLow && (
                  <path
                    d={chart.lineLow}
                    fill="none"
                    stroke="rgba(130, 201, 232, 0.42)"
                    strokeWidth="1.6"
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                  />
                )}

                {/* Main curve */}
                <path
                  d={chart.lineHigh}
                  fill="none"
                  stroke="url(#aeris-curve-stroke)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />

                {/* Data points & labels */}
                {chart.highPts.map((pt, i) => {
                  const isSelected = i === activeIdx;
                  const isHovered = i === hoveredIdx;
                  const dotColor = mode === 'temperature' ? '#F2B879' : '#78DCEB';
                  return (
                    <g
                      key={days[i].date}
                      onClick={() => setSelectedIdx(i)}
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer"
                    >
                      {/* Invisible larger hit target */}
                      <rect
                        x={pt.x - 32}
                        y={0}
                        width={64}
                        height={H}
                        fill="transparent"
                      />
                      {(isSelected || isHovered) && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={11}
                          fill={dotColor}
                          opacity={isSelected ? 0.22 : 0.14}
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected ? 4.8 : 3.2}
                        fill={isSelected ? dotColor : '#F4F6F7'}
                        stroke="#0B1419"
                        strokeWidth={1.6}
                      />
                      <text
                        x={pt.x}
                        y={pt.y - 12}
                        textAnchor="middle"
                        fill={isSelected ? '#F4F6F7' : '#AAB5BA'}
                        fontSize="11.5"
                        fontWeight={isSelected ? '500' : '300'}
                      >
                        {mode === 'temperature'
                          ? `${Math.round(pt.val)}°`
                          : `${Math.round(pt.val)}%`}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Floating hover tooltip */}
              {tooltipIdx !== null && chart.highPts[tooltipIdx] && days[tooltipIdx] && (
                <div
                  className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-white/15 bg-[#0E181E]/92 px-3 py-2 text-[11px] shadow-xl backdrop-blur-md"
                  style={{
                    left: `${(chart.highPts[tooltipIdx].x / W) * 100}%`,
                  }}
                >
                  <div className="font-medium text-[#F4F6F7]">
                    {tooltipIdx === 0
                      ? 'Today'
                      : formatIsoDateLabel(days[tooltipIdx].date, 'short')}
                  </div>
                  <div className="mt-0.5 text-[#AAB5BA]">
                    {mode === 'temperature'
                      ? `${formatTemp(days[tooltipIdx].tempMax, preferences.tempUnit)} / ${formatTemp(days[tooltipIdx].tempMin, preferences.tempUnit)}`
                      : `${days[tooltipIdx].precipitationProbabilityMax}% · ${days[tooltipIdx].precipitationSum.toFixed(1)} mm`}
                  </div>
                </div>
              )}
            </div>

            {/* Day Strip Selector */}
            <div className="mt-2 grid grid-cols-7 gap-2">
              {days.map((day, idx) => {
                const isSelected = idx === activeIdx;
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 transition ${
                      isSelected
                        ? 'border-white/20 bg-white/[0.11] text-[#F4F6F7]'
                        : 'border-transparent bg-white/[0.025] text-[#AAB5BA] hover:border-white/10 hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="text-[11px] font-medium">
                      {idx === 0 ? 'Today' : formatIsoDateLabel(day.date, 'weekday')}
                    </span>
                    <WeatherIcon code={day.weatherCode} isDay size={18} />
                    <div className="aeris-tabular flex items-center gap-1.5 text-[11px]">
                      <span className="text-[#F4F6F7]">
                        {formatTemp(day.tempMax, preferences.tempUnit)}
                      </span>
                      <span className="text-[#74848B]">
                        {formatTemp(day.tempMin, preferences.tempUnit)}
                      </span>
                    </div>
                    <span className="aeris-tabular text-[10px] text-[#82C9E8]/85">
                      {day.precipitationProbabilityMax}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Selected Day Detail Panel */}
      <AnimatePresence mode="wait">
        {selectedDay && selectedMeta && uvCat && (
          <motion.div
            key={selectedDay.date}
            initial={preferences.reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22 }}
            className="mt-5 grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="space-y-1">
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#74848B]">
                {activeIdx === 0 ? 'Today' : formatIsoDateLabel(selectedDay.date, 'full')}
              </div>
              <div className="flex items-center gap-2 text-sm text-[#F4F6F7]">
                <WeatherIcon code={selectedDay.weatherCode} isDay size={18} />
                <span>{selectedMeta.label}</span>
              </div>
              <p className="text-[11px] text-[#AAB5BA]">
                Feels {formatTemp(selectedDay.apparentTempMin, preferences.tempUnit)} –{' '}
                {formatTemp(selectedDay.apparentTempMax, preferences.tempUnit)}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#82C9E8]/12 text-[#82C9E8]">
                <Droplets size={16} />
              </span>
              <div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-[#74848B]">
                  Precipitation
                </div>
                <div className="aeris-tabular text-sm text-[#F4F6F7]">
                  {selectedDay.precipitationProbabilityMax}% · {selectedDay.precipitationSum.toFixed(1)} mm
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#78DCEB]/12 text-[#78DCEB]">
                <Wind size={16} />
              </span>
              <div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-[#74848B]">
                  Peak Wind
                </div>
                <div className="aeris-tabular text-sm text-[#F4F6F7]">
                  {formatWind(selectedDay.windSpeedMax, preferences.windUnit)}{' '}
                  <span className="text-xs text-[#AAB5BA]">
                    {degreesToCompass(selectedDay.windDirectionDominant)}
                  </span>
                </div>
                <div className="text-[11px] text-[#74848B]">
                  Gusts {formatWind(selectedDay.windGustsMax, preferences.windUnit)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] text-[#AAB5BA]">
                  <Sunrise size={13} className="text-[#F2B879]" />
                  <span className="aeris-tabular">
                    {formatWallTime(selectedDay.sunrise, preferences.timeFormat)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-[#AAB5BA]">
                  <Sunset size={13} className="text-[#82C9E8]" />
                  <span className="aeris-tabular">
                    {formatWallTime(selectedDay.sunset, preferences.timeFormat)}
                  </span>
                </div>
              </div>
              <div className="ml-auto text-right">
                <div className="text-[10px] uppercase tracking-[0.14em] text-[#74848B]">
                  UV Max
                </div>
                <div
                  className="aeris-tabular text-sm font-medium"
                  style={{ color: uvCat.color }}
                >
                  {selectedDay.uvIndexMax.toFixed(1)} · {uvCat.label}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  );
}
