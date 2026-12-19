import { Calendar, CloudRain, History, TrendingUp } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWeatherStore } from '../../hooks/useWeatherStore';
import {
  fetchHistoricalWeather,
  getDefaultHistoricalRange,
} from '../../services/historical';
import type { HistoricalData } from '../../types/weather';
import { findCurrentHourIndex, formatIsoDateLabel, formatWallHour } from '../../utils/time';
import { convertTemp } from '../../utils/units';
import { ErrorState } from '../ui/ErrorState';
import { GlassCard } from '../ui/GlassCard';
import { Skeleton } from '../ui/Skeleton';

const tooltipStyle = {
  backgroundColor: 'rgba(14, 24, 30, 0.94)',
  border: '1px solid rgba(255, 255, 255, 0.14)',
  borderRadius: '12px',
  fontSize: '12px',
  color: '#F4F6F7',
  backdropFilter: 'blur(12px)',
};

export function AnalyticsView() {
  const { selectedCity, forecast, preferences } = useWeatherStore();
  const initialRange = useMemo(() => getDefaultHistoricalRange(365), []);
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [activePreset, setActivePreset] = useState<number | 'custom'>(365);

  const [history, setHistory] = useState<HistoricalData | null>(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const loadHistory = (start: string, end: string) => {
    const controller = new AbortController();
    setHistoryLoading(true);
    setHistoryError(null);
    fetchHistoricalWeather(selectedCity, start, end, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setHistory(data);
        setHistoryLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setHistory(null);
        setHistoryError(
          err instanceof Error ? err.message : 'Unable to fetch historical archive data.'
        );
        setHistoryLoading(false);
      });
    return () => controller.abort();
  };

  useEffect(() => {
    if (!startDate || !endDate || startDate > endDate) return;
    return loadHistory(startDate, endDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCity.id, startDate, endDate]);

  const applyPreset = (days: number) => {
    const r = getDefaultHistoricalRange(days);
    setActivePreset(days);
    setStartDate(r.startDate);
    setEndDate(r.endDate);
  };

  // Forecast 48-hour chart data
  const forecastHourlyChart = useMemo(() => {
    if (!forecast) return [];
    const idx = findCurrentHourIndex(
      forecast.hourly.map((h) => h.time),
      forecast.current.time
    );
    return forecast.hourly.slice(idx, idx + 48).filter((_, i) => i % 2 === 0).map((h) => ({
      label: formatWallHour(h.time, preferences.timeFormat),
      temp: Number(convertTemp(h.temperature, preferences.tempUnit).toFixed(1)),
      feelsLike: Number(convertTemp(h.apparentTemperature, preferences.tempUnit).toFixed(1)),
      precipProb: h.precipitationProbability,
      precipMm: Number(h.precipitation.toFixed(2)),
    }));
  }, [forecast, preferences.tempUnit, preferences.timeFormat]);

  // Historical daily chart (downsample gently if > 120 points for crisp performance)
  const historicalDailyChart = useMemo(() => {
    if (!history) return [];
    const step = history.daily.length > 120 ? Math.ceil(history.daily.length / 90) : 1;
    return history.daily
      .filter((_, i) => i % step === 0)
      .map((d) => ({
        date: formatIsoDateLabel(d.date, 'short'),
        high: Number(convertTemp(d.tempMax, preferences.tempUnit).toFixed(1)),
        low: Number(convertTemp(d.tempMin, preferences.tempUnit).toFixed(1)),
        mean: Number(convertTemp(d.tempMean, preferences.tempUnit).toFixed(1)),
        precip: Number(d.precipitationSum.toFixed(1)),
      }));
  }, [history, preferences.tempUnit]);

  const monthlyChart = useMemo(() => {
    if (!history) return [];
    return history.monthlyAverages.map((m) => ({
      month: m.month,
      avgHigh: Number(convertTemp(m.avgHigh, preferences.tempUnit).toFixed(1)),
      avgLow: Number(convertTemp(m.avgLow, preferences.tempUnit).toFixed(1)),
      avgMean: Number(convertTemp(m.avgMean, preferences.tempUnit).toFixed(1)),
      totalPrecip: m.totalPrecip,
    }));
  }, [history, preferences.tempUnit]);

  // Compute summary stats from historical archive
  const archiveStats = useMemo(() => {
    if (!history || history.daily.length === 0) return null;
    const avgMean =
      history.daily.reduce((s, d) => s + d.tempMean, 0) / history.daily.length;
    const highest = Math.max(...history.daily.map((d) => d.tempMax));
    const lowest = Math.min(...history.daily.map((d) => d.tempMin));
    const totalPrecip = history.daily.reduce((s, d) => s + d.precipitationSum, 0);
    return {
      avgMean: convertTemp(avgMean, preferences.tempUnit).toFixed(1),
      highest: convertTemp(highest, preferences.tempUnit).toFixed(1),
      lowest: convertTemp(lowest, preferences.tempUnit).toFixed(1),
      totalPrecip: totalPrecip.toFixed(1),
      daysCount: history.daily.length,
    };
  }, [history, preferences.tempUnit]);

  const tempSuffix = `°${preferences.tempUnit}`;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-light tracking-tight text-[#F4F6F7]">
            Weather Analytics
          </h2>
          <p className="text-xs text-[#AAB5BA]">
            Separating forward-looking forecasts from verified Open-Meteo archive observations
          </p>
        </div>
      </div>

      {/* SECTION A: FORECAST */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#82C9E8]/35 bg-[#82C9E8]/12 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#82C9E8]">
            <TrendingUp size={11} />
            Forecast Data
          </span>
          <span className="text-[11px] text-[#74848B]">Next 48 hours · Open-Meteo Forecast</span>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {/* Temperature Trend */}
          <GlassCard className="p-5">
            <div className="mb-4">
              <h3 className="text-sm font-medium text-[#F4F6F7]">Temperature Trend</h3>
              <p className="text-[11px] text-[#74848B]">
                Ambient vs feels-like temperature ({tempSuffix})
              </p>
            </div>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={forecastHourlyChart}>
                  <defs>
                    <linearGradient id="tempTrendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F2B879" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="#F2B879" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#74848B', fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis tick={{ fill: '#74848B', fontSize: 10 }} axisLine={false} tickLine={false} unit="°" width={36} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 11, color: '#AAB5BA' }} />
                  <Area type="monotone" dataKey="temp" name={`Temp (${tempSuffix})`} stroke="#F2B879" strokeWidth={2} fill="url(#tempTrendGrad)" />
                  <Line type="monotone" dataKey="feelsLike" name={`Feels like (${tempSuffix})`} stroke="#82C9E8" strokeWidth={1.6} strokeDasharray="4 4" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          {/* Precipitation Probability */}
          <GlassCard className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-[#F4F6F7]">Precipitation Probability</h3>
                <p className="text-[11px] text-[#74848B]">Chance (%) and expected volume (mm)</p>
              </div>
              <CloudRain size={16} className="text-[#82C9E8]" />
            </div>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={forecastHourlyChart}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#74848B', fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis yAxisId="left" tick={{ fill: '#74848B', fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" width={38} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fill: '#74848B', fontSize: 10 }} axisLine={false} tickLine={false} width={32} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 11, color: '#AAB5BA' }} />
                  <Bar yAxisId="left" dataKey="precipProb" name="Chance (%)" fill="rgba(130, 201, 232, 0.52)" radius={[4, 4, 0, 0]} />
                  <Line yAxisId="right" type="monotone" dataKey="precipMm" name="Volume (mm)" stroke="#78DCEB" strokeWidth={2} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </div>
      </div>

      {/* SECTION B: HISTORICAL ARCHIVE */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F2B879]/35 bg-[#F2B879]/12 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#F2B879]">
              <History size={11} />
              Historical Observations
            </span>
            <span className="text-[11px] text-[#74848B]">Open-Meteo Archive API</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-white/10 bg-white/[0.04] p-1 text-xs">
              {([
                { days: 30, label: '30D' },
                { days: 90, label: '90D' },
                { days: 365, label: '1Y' },
              ]).map((p) => (
                <button
                  key={p.days}
                  type="button"
                  onClick={() => applyPreset(p.days)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    activePreset === p.days
                      ? 'bg-white/[0.14] text-[#F4F6F7]'
                      : 'text-[#74848B] hover:text-[#AAB5BA]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="glass-pill flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] text-[#AAB5BA]">
              <Calendar size={12} className="text-[#F2B879]" />
              <input
                type="date"
                value={startDate}
                max={endDate}
                onChange={(e) => {
                  setActivePreset('custom');
                  setStartDate(e.target.value);
                }}
                className="bg-transparent text-[#F4F6F7] focus:outline-none [color-scheme:dark]"
                aria-label="Historical start date"
              />
              <span>–</span>
              <input
                type="date"
                value={endDate}
                min={startDate}
                max={initialRange.endDate}
                onChange={(e) => {
                  setActivePreset('custom');
                  setEndDate(e.target.value);
                }}
                className="bg-transparent text-[#F4F6F7] focus:outline-none [color-scheme:dark]"
                aria-label="Historical end date"
              />
            </div>
          </div>
        </div>

        {historyError && (
          <ErrorState
            compact
            title="Unable to load historical weather archive"
            message={historyError}
            onRetry={() => loadHistory(startDate, endDate)}
          />
        )}

        {historyLoading && !history && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Skeleton className="h-[290px] w-full rounded-2xl" />
            <Skeleton className="h-[290px] w-full rounded-2xl" />
          </div>
        )}

        {archiveStats && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <GlassCard className="p-4">
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#74848B]">Period Average</div>
              <div className="aeris-tabular mt-1 text-2xl font-extralight text-[#F4F6F7]">
                {archiveStats.avgMean}{tempSuffix}
              </div>
              <div className="text-[10px] text-[#AAB5BA]">{archiveStats.daysCount} observed days</div>
            </GlassCard>
            <GlassCard className="p-4">
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#74848B]">Recorded Peak</div>
              <div className="aeris-tabular mt-1 text-2xl font-extralight text-[#F2B879]">
                {archiveStats.highest}{tempSuffix}
              </div>
              <div className="text-[10px] text-[#AAB5BA]">Daily maximum</div>
            </GlassCard>
            <GlassCard className="p-4">
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#74848B]">Recorded Low</div>
              <div className="aeris-tabular mt-1 text-2xl font-extralight text-[#82C9E8]">
                {archiveStats.lowest}{tempSuffix}
              </div>
              <div className="text-[10px] text-[#AAB5BA]">Daily minimum</div>
            </GlassCard>
            <GlassCard className="p-4">
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#74848B]">Total Rainfall</div>
              <div className="aeris-tabular mt-1 text-2xl font-extralight text-[#78DCEB]">
                {archiveStats.totalPrecip} mm
              </div>
              <div className="text-[10px] text-[#AAB5BA]">Cumulative observed</div>
            </GlassCard>
          </div>
        )}

        {history && (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {/* High / Low Historical Range */}
            <GlassCard className="p-5">
              <div className="mb-4">
                <h3 className="text-sm font-medium text-[#F4F6F7]">
                  Historical High & Low Range
                </h3>
                <p className="text-[11px] text-[#74848B]">
                  {history.startDate} to {history.endDate} · Observed archive
                </p>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={historicalDailyChart}>
                    <defs>
                      <linearGradient id="histHighGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#F2B879" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#F2B879" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="histLowGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#82C9E8" stopOpacity={0.2} />
                        <stop offset="100%" stopColor="#82C9E8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fill: '#74848B', fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={28} />
                    <YAxis tick={{ fill: '#74848B', fontSize: 10 }} axisLine={false} tickLine={false} unit="°" width={36} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 11, color: '#AAB5BA' }} />
                    <Area type="monotone" dataKey="high" name={`High (${tempSuffix})`} stroke="#F2B879" strokeWidth={1.8} fill="url(#histHighGrad)" />
                    <Area type="monotone" dataKey="low" name={`Low (${tempSuffix})`} stroke="#82C9E8" strokeWidth={1.8} fill="url(#histLowGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* Monthly Averages */}
            <GlassCard className="p-5">
              <div className="mb-4">
                <h3 className="text-sm font-medium text-[#F4F6F7]">
                  Monthly Averages & Rainfall
                </h3>
                <p className="text-[11px] text-[#74848B]">
                  Aggregated monthly mean temperatures and precipitation total
                </p>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChart}>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: '#74848B', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#74848B', fontSize: 10 }} axisLine={false} tickLine={false} unit="°" width={36} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 11, color: '#AAB5BA' }} />
                    <Bar dataKey="avgHigh" name={`Avg High (${tempSuffix})`} fill="rgba(242,184,121,0.72)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="avgLow" name={`Avg Low (${tempSuffix})`} fill="rgba(130,201,232,0.62)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>
        )}
      </div>
    </div>
  );
}
