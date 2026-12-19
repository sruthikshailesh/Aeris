import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useMemo } from 'react';
import {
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
import { getUsAqiCategory } from '../../utils/aqi';
import { findCurrentHourIndex, formatAlertTimestamp, formatWallHour } from '../../utils/time';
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

export function AirQualityView() {
  const {
    selectedCity,
    forecast,
    airQuality,
    airQualityLoading,
    airQualityError,
    alerts,
    alertsLoading,
    alertsError,
    preferences,
    refreshAll,
  } = useWeatherStore();

  const category = getUsAqiCategory(airQuality?.usAqi ?? null);

  const aqiChartData = useMemo(() => {
    if (!airQuality || !airQuality.hourly.length) return [];
    const currentIso = forecast?.current.time ?? airQuality.hourly[0].time;
    const startIdx = findCurrentHourIndex(
      airQuality.hourly.map((h) => h.time),
      currentIso
    );
    return airQuality.hourly.slice(startIdx, startIdx + 24).map((h) => ({
      time: formatWallHour(h.time, preferences.timeFormat),
      aqi: h.usAqi ?? null,
      pm25: h.pm25 ?? null,
    }));
  }, [airQuality, forecast, preferences.timeFormat]);

  const pollutants = [
    { label: 'PM2.5', value: airQuality?.pm25, unit: 'µg/m³' },
    { label: 'PM10', value: airQuality?.pm10, unit: 'µg/m³' },
    { label: 'Ozone (O₃)', value: airQuality?.ozone, unit: 'µg/m³' },
    { label: 'NO₂', value: airQuality?.nitrogenDioxide, unit: 'µg/m³' },
    { label: 'SO₂', value: airQuality?.sulphurDioxide, unit: 'µg/m³' },
    { label: 'CO', value: airQuality?.carbonMonoxide, unit: 'µg/m³' },
  ];

  return (
    <div className="space-y-8 pb-8">
      {airQualityError && (
        <ErrorState compact title="Air quality unavailable" message={airQualityError} onRetry={refreshAll} />
      )}

      {airQualityLoading && !airQuality ? (
        <Skeleton className="h-64 rounded-lg" />
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
            <div>
              <h2 className="text-sm font-medium text-ink-secondary">US Air Quality Index</h2>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="tabular text-5xl font-light tracking-tight text-ink">
                  {airQuality?.usAqi !== null && airQuality?.usAqi !== undefined
                    ? Math.round(airQuality.usAqi)
                    : '—'}
                </span>
                <span className="text-base font-medium text-ink">{category.label}</span>
                {airQuality?.europeanAqi !== null && airQuality?.europeanAqi !== undefined && (
                  <span className="tabular font-mono text-xs text-ink-secondary">
                    EU AQI: {Math.round(airQuality.europeanAqi)}
                  </span>
                )}
              </div>
              <p className="mt-2 max-w-xl text-sm text-ink-secondary">{category.summary}</p>
            </div>
            <span className="font-mono text-xs text-ink-secondary">Scale range: {category.range}</span>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* 24-hour trend chart */}
            <div className="rounded-lg border border-line bg-surface p-4 xl:col-span-8">
              <h3 className="text-sm font-medium text-ink">24-hour AQI and PM2.5</h3>
              <p className="mb-3 text-xs text-ink-secondary">Open-Meteo Air Quality forecast</p>
              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={aqiChartData}>
                    <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                    <XAxis
                      dataKey="time"
                      tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                      axisLine={{ stroke: 'var(--border)' }}
                      tickLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      yAxisId="aqi"
                      tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={42}
                      label={{
                        value: 'AQI',
                        angle: -90,
                        position: 'insideLeft',
                        fill: 'var(--chart-axis)',
                        fontSize: 10,
                      }}
                    />
                    <YAxis
                      yAxisId="pm"
                      orientation="right"
                      tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={46}
                      label={{
                        value: 'µg/m³',
                        angle: 90,
                        position: 'insideRight',
                        fill: 'var(--chart-axis)',
                        fontSize: 10,
                      }}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
                    <Line
                      yAxisId="aqi"
                      type="monotone"
                      dataKey="aqi"
                      name="US AQI (solid)"
                      stroke="var(--text)"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      yAxisId="pm"
                      type="monotone"
                      dataKey="pm25"
                      name="PM2.5 µg/m³ (dashed)"
                      stroke="var(--accent)"
                      strokeWidth={1.75}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Guidance */}
            <div className="rounded-lg border border-line bg-surface p-4 xl:col-span-4">
              <h3 className="text-sm font-medium text-ink">Health guidance</h3>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-ink-secondary">
                {category.recommendations.map((rec, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-accent" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Pollutants Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {pollutants.map((p) => (
              <div key={p.label} className="rounded-lg border border-line bg-surface p-3.5">
                <div className="text-xs text-ink-secondary">{p.label}</div>
                <div className="tabular mt-1.5 font-mono text-lg font-medium text-ink">
                  {p.value !== null && p.value !== undefined ? p.value.toFixed(1) : '—'}
                </div>
                <div className="text-xs text-ink-secondary">{p.unit}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Official Weather Alerts */}
      <section className="space-y-3 border-t border-line pt-6" aria-labelledby="alerts-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="alerts-heading" className="text-base font-semibold text-ink">
            Official weather alerts
          </h2>
          {alerts && <span className="text-xs text-ink-secondary">Source: {alerts.provider}</span>}
        </div>

        {alertsLoading && !alerts && <Skeleton className="h-24 rounded-lg" />}

        {alertsError && (
          <ErrorState compact title="Unable to load weather alerts" message={alertsError} onRetry={refreshAll} />
        )}

        {alerts && !alerts.supported && (
          <div className="flex items-start gap-3 rounded-lg border border-line bg-surface p-4 text-sm text-ink-secondary">
            <Info size={16} className="mt-0.5 shrink-0 text-ink-secondary" />
            <div>
              <div className="font-medium text-ink">
                Official alerts unavailable for {selectedCity.country}
              </div>
              <p className="mt-1 leading-relaxed">{alerts.reason}</p>
            </div>
          </div>
        )}

        {alerts && alerts.supported && alerts.alerts.length === 0 && (
          <div className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4 text-sm">
            <CheckCircle2 size={16} className="shrink-0 text-accent" />
            <span className="text-ink">
              No active official warnings or advisories for {selectedCity.name}.
            </span>
          </div>
        )}

        {alerts && alerts.supported && alerts.alerts.length > 0 && (
          <div className="space-y-3">
            {alerts.alerts.map((alert) => (
              <div
                key={alert.id}
                className="space-y-2 rounded-lg border border-[var(--warn)]/50 bg-[var(--warn-soft)] p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-semibold text-[var(--warn)]">
                    <AlertTriangle size={16} />
                    {alert.event}
                  </span>
                  <span className="rounded border border-[var(--warn)]/40 px-2 py-0.5 text-xs font-medium text-[var(--warn)]">
                    {alert.severity}
                  </span>
                </div>
                <p className="font-medium text-ink">{alert.headline}</p>
                <p className="tabular font-mono text-xs text-ink-secondary">
                  {alert.areaDesc} · {formatAlertTimestamp(alert.effective, forecast?.timezone)} –{' '}
                  {formatAlertTimestamp(alert.expires, forecast?.timezone)}
                </p>
                {alert.description && (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-ink">
                    {alert.description}
                  </p>
                )}
                {alert.instruction && (
                  <p className="border-t border-[var(--warn)]/25 pt-2 text-xs font-medium text-ink">
                    {alert.instruction}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
