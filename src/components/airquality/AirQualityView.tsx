import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Eye,
  Info,
  ShieldAlert,
  Sun,
  Wind,
} from 'lucide-react';
import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWeatherStore } from '../../hooks/useWeatherStore';
import { getUsAqiCategory } from '../../utils/aqi';
import { findCurrentHourIndex, formatAlertTimestamp, formatWallHour } from '../../utils/time';
import { formatVisibility, formatWind, getUvCategory } from '../../utils/units';
import { ErrorState } from '../ui/ErrorState';
import { GlassCard } from '../ui/GlassCard';
import { Skeleton } from '../ui/Skeleton';

const tooltipStyle = {
  backgroundColor: 'rgba(14, 24, 30, 0.94)',
  border: '1px solid rgba(255, 255, 255, 0.14)',
  borderRadius: '12px',
  fontSize: '12px',
  color: '#F4F6F7',
};

function severityBadgeClass(severity: string): string {
  switch (severity) {
    case 'Extreme':
      return 'border-red-400/40 bg-red-400/15 text-red-200';
    case 'Severe':
      return 'border-orange-300/40 bg-orange-300/15 text-orange-200';
    case 'Moderate':
      return 'border-[#F2B879]/40 bg-[#F2B879]/15 text-[#F2B879]';
    default:
      return 'border-[#82C9E8]/35 bg-[#82C9E8]/12 text-[#82C9E8]';
  }
}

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
  const uv = getUvCategory(airQuality?.uvIndex ?? forecast?.current.uvIndex ?? 0);

  const aqiChartData = useMemo(() => {
    if (!airQuality || !airQuality.hourly.length) return [];
    const currentIso = forecast?.current.time ?? airQuality.hourly[0].time;
    const startIdx = findCurrentHourIndex(
      airQuality.hourly.map((h) => h.time),
      currentIso
    );
    return airQuality.hourly.slice(startIdx, startIdx + 24).map((h) => ({
      time: formatWallHour(h.time, preferences.timeFormat),
      aqi: h.usAqi ?? 0,
      pm25: h.pm25 ?? 0,
    }));
  }, [airQuality, forecast, preferences.timeFormat]);

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h2 className="text-xl font-light tracking-tight text-[#F4F6F7]">
          Air Quality & Alerts
        </h2>
        <p className="text-xs text-[#AAB5BA]">
          Live particulate readings for {selectedCity.name} and verified public weather alerts
        </p>
      </div>

      {airQualityError && (
        <ErrorState
          compact
          title="Air quality feed unavailable"
          message={airQualityError}
          onRetry={refreshAll}
        />
      )}

      {airQualityLoading && !airQuality ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Skeleton className="h-60 lg:col-span-5 rounded-2xl" />
          <Skeleton className="h-60 lg:col-span-7 rounded-2xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Primary AQI Gauge Card */}
          <GlassCard className="flex flex-col justify-between gap-5 p-6 xl:col-span-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] uppercase tracking-[0.16em] text-[#AAB5BA]">
                  US Air Quality Index
                </div>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="aeris-tabular text-6xl font-extralight text-[#F4F6F7]">
                    {airQuality?.usAqi !== null && airQuality?.usAqi !== undefined
                      ? Math.round(airQuality.usAqi)
                      : '—'}
                  </span>
                  <span
                    className="rounded-full px-3 py-1 text-xs font-medium"
                    style={{ backgroundColor: category.bgTint, color: category.color }}
                  >
                    {category.label}
                  </span>
                </div>
              </div>
              {airQuality?.europeanAqi !== null && airQuality?.europeanAqi !== undefined && (
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-[0.12em] text-[#74848B]">
                    EU AQI
                  </div>
                  <div className="aeris-tabular text-lg font-light text-[#AAB5BA]">
                    {Math.round(airQuality.europeanAqi)}
                  </div>
                </div>
              )}
            </div>

            {/* Spectrum bar */}
            <div>
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-gradient-to-r from-[#78DCEB] via-[#F2B879] via-60% to-[#CF5363]">
                {airQuality?.usAqi !== null && airQuality?.usAqi !== undefined && (
                  <span
                    className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0B1419] bg-[#F4F6F7] shadow"
                    style={{ left: `${Math.min(98, Math.max(2, (airQuality.usAqi / 300) * 100))}%` }}
                  />
                )}
              </div>
              <div className="mt-2 flex justify-between text-[10px] text-[#74848B]">
                <span>0 Good</span>
                <span>100 Mod</span>
                <span>200 Unhealthy</span>
                <span>300+</span>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#AAB5BA]">{category.summary}</p>
          </GlassCard>

          {/* Recommendations + Hourly AQI Chart */}
          <GlassCard className="flex flex-col justify-between gap-4 p-6 xl:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-medium text-[#F4F6F7]">24-hour AQI outlook</h3>
                <p className="text-[11px] text-[#9FB0B8]">
                  Hourly forecast from Open-Meteo Air Quality API
                </p>
              </div>
              <span className="text-[11px] text-[#9FB0B8]">Range: {category.range}</span>
            </div>

            <div className="h-[150px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={aqiChartData}>
                  <defs>
                    <linearGradient id="aqiGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={category.color} stopOpacity={0.3} />
                      <stop offset="100%" stopColor={category.color} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="time" tick={{ fill: '#9FB0B8', fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis tick={{ fill: '#9FB0B8', fontSize: 10 }} axisLine={false} tickLine={false} width={40} label={{ value: 'AQI', angle: -90, position: 'insideLeft', fill: '#9FB0B8', fontSize: 10 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="aqi" name="US AQI" stroke={category.color} strokeWidth={2} fill="url(#aqiGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <ul className="space-y-1.5 border-t border-white/10 pt-3">
              {category.recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-[#D8E0E4]">
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#78DCEB]" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </GlassCard>
        </div>
      )}

      {/* Detailed Particulate & Atmospheric Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <GlassCard className="p-4">
          <div className="text-[10px] uppercase tracking-[0.14em] text-[#74848B]">PM2.5</div>
          <div className="aeris-tabular mt-1.5 text-2xl font-extralight text-[#F4F6F7]">
            {airQuality?.pm25 !== null && airQuality?.pm25 !== undefined
              ? airQuality.pm25.toFixed(1)
              : '—'}
          </div>
          <div className="text-[10px] text-[#AAB5BA]">µg/m³ fine</div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="text-[10px] uppercase tracking-[0.14em] text-[#74848B]">PM10</div>
          <div className="aeris-tabular mt-1.5 text-2xl font-extralight text-[#F4F6F7]">
            {airQuality?.pm10 !== null && airQuality?.pm10 !== undefined
              ? airQuality.pm10.toFixed(1)
              : '—'}
          </div>
          <div className="text-[10px] text-[#AAB5BA]">µg/m³ coarse</div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#74848B]">
            <span>UV Index</span>
            <Sun size={12} style={{ color: uv.color }} />
          </div>
          <div className="aeris-tabular mt-1.5 text-2xl font-extralight text-[#F4F6F7]">
            {(airQuality?.uvIndex ?? forecast?.current.uvIndex ?? 0).toFixed(1)}
          </div>
          <div className="text-[10px]" style={{ color: uv.color }}>
            {uv.label}
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#74848B]">
            <span>Humidity</span>
            <Droplets size={12} className="text-[#82C9E8]" />
          </div>
          <div className="aeris-tabular mt-1.5 text-2xl font-extralight text-[#F4F6F7]">
            {forecast ? `${forecast.current.humidity}%` : '—'}
          </div>
          <div className="text-[10px] text-[#AAB5BA]">Relative</div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#74848B]">
            <span>Wind</span>
            <Wind size={12} className="text-[#78DCEB]" />
          </div>
          <div className="aeris-tabular mt-1.5 text-2xl font-extralight text-[#F4F6F7]">
            {forecast
              ? formatWind(forecast.current.windSpeed, preferences.windUnit).split(' ')[0]
              : '—'}
          </div>
          <div className="text-[10px] text-[#AAB5BA]">
            {preferences.windUnit === 'mph' ? 'mph' : 'km/h'}
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#74848B]">
            <span>Visibility</span>
            <Eye size={12} className="text-[#82C9E8]" />
          </div>
          <div className="aeris-tabular mt-1.5 text-2xl font-extralight text-[#F4F6F7]">
            {forecast
              ? formatVisibility(forecast.current.visibility, preferences.windUnit)
              : '—'}
          </div>
          <div className="text-[10px] text-[#AAB5BA]">Horizontal</div>
        </GlassCard>
      </div>

      {/* Trace Gases Row */}
      {airQuality && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Ozone (O₃)', value: airQuality.ozone, unit: 'µg/m³' },
            { label: 'Nitrogen Dioxide (NO₂)', value: airQuality.nitrogenDioxide, unit: 'µg/m³' },
            { label: 'Sulphur Dioxide (SO₂)', value: airQuality.sulphurDioxide, unit: 'µg/m³' },
            { label: 'Carbon Monoxide (CO)', value: airQuality.carbonMonoxide, unit: 'µg/m³' },
          ].map((gas) => (
            <GlassCard key={gas.label} className="flex items-center justify-between p-4">
              <span className="text-xs text-[#AAB5BA]">{gas.label}</span>
              <span className="aeris-tabular text-sm font-normal text-[#F4F6F7]">
                {gas.value !== null ? `${gas.value.toFixed(1)} ${gas.unit}` : '—'}
              </span>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Official Weather Alerts Section */}
      <section className="space-y-3 pt-2" aria-label="Official weather alerts">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-medium text-[#F4F6F7]">
            <ShieldAlert size={16} className="text-[#F2B879]" />
            Active Weather Alerts
          </h3>
          {alerts && (
            <span className="text-[11px] text-[#74848B]">Provider: {alerts.provider}</span>
          )}
        </div>

        {alertsLoading && !alerts && <Skeleton className="h-28 w-full rounded-2xl" />}

        {alertsError && (
          <ErrorState
            compact
            title="Unable to check official alerts"
            message={alertsError}
            onRetry={refreshAll}
          />
        )}

        {alerts && !alerts.supported && (
          <GlassCard className="flex items-start gap-3.5 border-white/12 p-5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-[#82C9E8]">
              <Info size={17} />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-medium text-[#F4F6F7]">
                Official alerts unavailable for {selectedCity.country}
              </h4>
              <p className="text-xs leading-relaxed text-[#AAB5BA]">{alerts.reason}</p>
            </div>
          </GlassCard>
        )}

        {alerts && alerts.supported && alerts.alerts.length === 0 && (
          <GlassCard className="flex items-center gap-3.5 p-5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#78DCEB]/12 text-[#78DCEB]">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <h4 className="text-sm font-medium text-[#F4F6F7]">No active official alerts</h4>
              <p className="text-xs text-[#AAB5BA]">
                NOAA / National Weather Service currently reports no active warnings or advisories for {selectedCity.name}.
              </p>
            </div>
          </GlassCard>
        )}

        {alerts && alerts.supported && alerts.alerts.length > 0 && (
          <div className="space-y-3">
            {alerts.alerts.map((alert) => (
              <GlassCard key={alert.id} className="space-y-3 border-[#F2B879]/25 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle size={17} className="shrink-0 text-[#F2B879]" />
                    <h4 className="text-sm font-medium text-[#F4F6F7]">{alert.event}</h4>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${severityBadgeClass(alert.severity)}`}
                  >
                    {alert.severity}
                  </span>
                </div>
                <p className="text-xs font-medium text-[#D8E0E4]">{alert.headline}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#74848B]">
                  <span>Area: {alert.areaDesc}</span>
                  <span>
                    Valid: {formatAlertTimestamp(alert.effective, forecast?.timezone)} –{' '}
                    {formatAlertTimestamp(alert.expires, forecast?.timezone)}
                  </span>
                </div>
                {alert.description && (
                  <p className="aeris-scroll max-h-36 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-[#AAB5BA]">
                    {alert.description}
                  </p>
                )}
                {alert.instruction && (
                  <p className="rounded-xl bg-white/[0.04] p-3 text-xs text-[#F2B879]/90">
                    {alert.instruction}
                  </p>
                )}
              </GlassCard>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
