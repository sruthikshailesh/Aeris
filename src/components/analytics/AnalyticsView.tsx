import { Calendar, History } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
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
import { Skeleton } from '../ui/Skeleton';

const tooltipStyle = {
  backgroundColor: 'var(--surface)',
  border: '1px solid var(--border-strong)',
  borderRadius: '6px',
  fontSize: '12px',
  color: 'var(--text)',
  boxShadow: 'none',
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

  const forecastHourlyChart = useMemo(() => {
    if (!forecast) return [];
    const idx = findCurrentHourIndex(
      forecast.hourly.map((h) => h.time),
      forecast.current.time
    );
    return forecast.hourly
      .slice(idx, idx + 48)
      .filter((_, i) => i % 2 === 0)
      .map((h) => ({
        label: formatWallHour(h.time, preferences.timeFormat),
        temp: Number(convertTemp(h.temperature, preferences.tempUnit).toFixed(1)),
        feelsLike: Number(convertTemp(h.apparentTemperature, preferences.tempUnit).toFixed(1)),
        precipProb: h.precipitationProbability,
      }));
  }, [forecast, preferences.tempUnit, preferences.timeFormat]);

  const historicalDailyChart = useMemo(() => {
    if (!history) return [];
    const step = history.daily.length > 120 ? Math.ceil(history.daily.length / 90) : 1;
    return history.daily
      .filter((_, i) => i % step === 0)
      .map((d) => ({
        date: formatIsoDateLabel(d.date, 'short'),
        high: Number(convertTemp(d.tempMax, preferences.tempUnit).toFixed(1)),
        low: Number(convertTemp(d.tempMin, preferences.tempUnit).toFixed(1)),
      }));
  }, [history, preferences.tempUnit]);

  const monthlyChart = useMemo(() => {
    if (!history) return [];
    return history.monthlyAverages.map((m) => ({
      month: m.month,
      avgHigh: Number(convertTemp(m.avgHigh, preferences.tempUnit).toFixed(1)),
      avgLow: Number(convertTemp(m.avgLow, preferences.tempUnit).toFixed(1)),
    }));
  }, [history, preferences.tempUnit]);

  const archiveStats = useMemo(() => {
    if (!history || history.daily.length === 0) return null;
    const avgMean = history.daily.reduce((s, d) => s + d.tempMean, 0) / history.daily.length;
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
    <div className="space-y-8">
      {/* Forecast Section */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-ink">48-hour forecast</h2>
          <p className="text-xs text-ink-secondary">
            Temperature trend and precipitation probability from Open-Meteo Forecast API
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="rounded-lg border border-line bg-surface p-4">
            <h3 className="text-sm font-medium text-ink">Temperature ({tempSuffix})</h3>
            <p className="mb-3 text-xs text-ink-secondary">Actual vs feels-like temperature</p>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={forecastHourlyChart}>
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                    axisLine={{ stroke: 'var(--border)' }}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    unit={tempSuffix}
                    width={46}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
                  <Line
                    type="monotone"
                    dataKey="temp"
                    name={`Temperature ${tempSuffix} (solid)`}
                    stroke="var(--text)"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="feelsLike"
                    name={`Feels like ${tempSuffix} (dashed)`}
                    stroke="var(--accent)"
                    strokeWidth={1.75}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-lg border border-line bg-surface p-4">
            <h3 className="text-sm font-medium text-ink">Precipitation chance (%)</h3>
            <p className="mb-3 text-xs text-ink-secondary">Hourly probability over next 48 hours</p>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={forecastHourlyChart}>
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                    axisLine={{ stroke: 'var(--border)' }}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    domain={[0, 100]}
                    unit="%"
                    width={40}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
                  <Bar
                    dataKey="precipProb"
                    name="Precipitation chance (%)"
                    fill="var(--accent)"
                    radius={[2, 2, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Historical Observations Section */}
      <section className="space-y-4 border-t border-line pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
              <History size={16} className="text-ink-secondary" />
              Historical observations
            </h2>
            <p className="text-xs text-ink-secondary">
              Past measured weather from Open-Meteo Archive API (separate from forecasts)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-md border border-line bg-surface p-0.5 text-xs">
              {([
                { days: 30, label: '30d' },
                { days: 90, label: '90d' },
                { days: 365, label: '1y' },
              ]).map((p) => (
                <button
                  key={p.days}
                  type="button"
                  onClick={() => applyPreset(p.days)}
                  className={`rounded px-2.5 py-1 transition ${
                    activePreset === p.days
                      ? 'bg-surface-subtle font-medium text-ink'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs text-ink-secondary">
              <Calendar size={13} />
              <input
                type="date"
                value={startDate}
                max={endDate}
                onChange={(e) => {
                  setActivePreset('custom');
                  setStartDate(e.target.value);
                }}
                className="bg-transparent font-mono text-xs text-ink focus:outline-none"
                aria-label="Historical start date"
              />
              <span>to</span>
              <input
                type="date"
                value={endDate}
                min={startDate}
                max={initialRange.endDate}
                onChange={(e) => {
                  setActivePreset('custom');
                  setEndDate(e.target.value);
                }}
                className="bg-transparent font-mono text-xs text-ink focus:outline-none"
                aria-label="Historical end date"
              />
            </div>
          </div>
        </div>

        {historyError && (
          <ErrorState
            compact
            title="Unable to load historical archive"
            message={historyError}
            onRetry={() => loadHistory(startDate, endDate)}
          />
        )}

        {historyLoading && !history && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Skeleton className="h-[280px] rounded-lg" />
            <Skeleton className="h-[280px] rounded-lg" />
          </div>
        )}

        {archiveStats && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-lg border border-line bg-surface p-3.5">
              <div className="text-xs text-ink-secondary">Mean temperature</div>
              <div className="tabular mt-1 text-xl font-medium text-ink">
                {archiveStats.avgMean}{tempSuffix}
              </div>
              <div className="text-xs text-ink-secondary">{archiveStats.daysCount} days</div>
            </div>
            <div className="rounded-lg border border-line bg-surface p-3.5">
              <div className="text-xs text-ink-secondary">Highest recorded</div>
              <div className="tabular mt-1 text-xl font-medium text-ink">
                {archiveStats.highest}{tempSuffix}
              </div>
              <div className="text-xs text-ink-secondary">Daily high</div>
            </div>
            <div className="rounded-lg border border-line bg-surface p-3.5">
              <div className="text-xs text-ink-secondary">Lowest recorded</div>
              <div className="tabular mt-1 text-xl font-medium text-ink">
                {archiveStats.lowest}{tempSuffix}
              </div>
              <div className="text-xs text-ink-secondary">Daily low</div>
            </div>
            <div className="rounded-lg border border-line bg-surface p-3.5">
              <div className="text-xs text-ink-secondary">Total precipitation</div>
              <div className="tabular mt-1 text-xl font-medium text-ink">
                {archiveStats.totalPrecip} mm
              </div>
              <div className="text-xs text-ink-secondary">Cumulative</div>
            </div>
          </div>
        )}

        {history && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <div className="rounded-lg border border-line bg-surface p-4">
              <h3 className="text-sm font-medium text-ink">Daily high and low ({tempSuffix})</h3>
              <p className="mb-3 text-xs text-ink-secondary">
                Observed from {history.startDate} to {history.endDate}
              </p>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={historicalDailyChart}>
                    <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                      axisLine={{ stroke: 'var(--border)' }}
                      tickLine={false}
                      minTickGap={28}
                    />
                    <YAxis
                      tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      unit="°"
                      width={38}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
                    <Area
                      type="monotone"
                      dataKey="high"
                      name={`Daily high (${tempSuffix})`}
                      stroke="var(--text)"
                      fill="transparent"
                      strokeWidth={1.75}
                    />
                    <Area
                      type="monotone"
                      dataKey="low"
                      name={`Daily low (${tempSuffix})`}
                      stroke="var(--accent)"
                      fill="transparent"
                      strokeWidth={1.75}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-line bg-surface p-4">
              <h3 className="text-sm font-medium text-ink">Monthly averages ({tempSuffix})</h3>
              <p className="mb-3 text-xs text-ink-secondary">
                Average daily high and low by calendar month
              </p>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChart}>
                    <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                    <XAxis
                      dataKey="month"
                      tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                      axisLine={{ stroke: 'var(--border)' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      unit="°"
                      width={38}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
                    <Bar dataKey="avgHigh" name={`Avg high (${tempSuffix})`} fill="var(--text)" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="avgLow" name={`Avg low (${tempSuffix})`} fill="var(--accent)" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
