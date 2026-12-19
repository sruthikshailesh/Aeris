import {
  Activity,
  CloudRain,
  Compass,
  Info,
  Shirt,
  Sparkles,
  Umbrella,
} from 'lucide-react';
import { useMemo } from 'react';
import { useWeatherStore } from '../../hooks/useWeatherStore';
import {
  generateWeatherInsights,
  type WeatherInsight,
} from '../../utils/insightsEngine';
import { ErrorState } from '../ui/ErrorState';
import { GlassCard } from '../ui/GlassCard';
import { Skeleton } from '../ui/Skeleton';

function getInsightIcon(category: WeatherInsight['category']) {
  switch (category) {
    case 'summary':
      return Sparkles;
    case 'outdoor':
      return Compass;
    case 'umbrella':
      return Umbrella;
    case 'clothing':
      return Shirt;
    case 'exercise':
      return Activity;
    case 'rain':
      return CloudRain;
  }
}

function getToneAccent(tone: WeatherInsight['tone']): string {
  switch (tone) {
    case 'amber':
      return '#F2B879';
    case 'cyan':
      return '#78DCEB';
    case 'sky':
      return '#82C9E8';
    default:
      return '#AAB5BA';
  }
}

export function InsightsView() {
  const { forecast, forecastLoading, forecastError, airQuality, preferences, refreshAll } =
    useWeatherStore();

  const insights = useMemo(() => {
    if (!forecast) return [];
    return generateWeatherInsights(
      forecast,
      airQuality,
      preferences.timeFormat,
      preferences.tempUnit,
      preferences.windUnit
    );
  }, [forecast, airQuality, preferences.timeFormat, preferences.tempUnit, preferences.windUnit]);

  if (forecastLoading && !forecast) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-44 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (forecastError && !forecast) {
    return (
      <ErrorState
        title="Insights unavailable without live forecast"
        message={forecastError}
        onRetry={refreshAll}
      />
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-light tracking-tight text-[#F4F6F7]">
            Weather Insights
          </h2>
          <p className="text-xs text-[#AAB5BA]">
            Practical planning guidance derived directly from live Open-Meteo data
          </p>
        </div>

        <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs text-[#D6E2EB]">
          <Info size={12} className="text-[#9FD6EE]" />
          Forecast rules
        </span>
      </div>

      {/* Straightforward note */}
      <GlassCard className="flex items-start gap-3 p-4 text-xs text-[#C8D5DE]">
        <Info size={15} className="mt-0.5 shrink-0 text-[#9FD6EE]" />
        <p className="leading-relaxed">
          Tips below are calculated directly in your browser from live Open-Meteo temperature, wind, UV, rain probability, and air quality readings.
        </p>
      </GlassCard>

      {/* Insight Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {insights.map((insight) => {
          const Icon = getInsightIcon(insight.category);
          const accent = getToneAccent(insight.tone);
          return (
            <GlassCard
              key={insight.id}
              className="flex flex-col justify-between gap-4 p-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10"
                      style={{ backgroundColor: `${accent}1A`, color: accent }}
                    >
                      <Icon size={17} strokeWidth={1.7} />
                    </span>
                    <span className="text-xs font-medium text-[#D6E2EB]">
                      {insight.title}
                    </span>
                  </div>

                  {typeof insight.score === 'number' && (
                    <span
                      className="aeris-tabular rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-0.5 text-xs font-medium"
                      style={{ color: accent }}
                    >
                      {insight.score}/100
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-normal text-[#F4F6F7]">
                    {insight.headline}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#C6D0D4]">
                    {insight.detail}
                  </p>
                </div>

                {typeof insight.score === 'number' && (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${insight.score}%`, backgroundColor: accent }}
                    />
                  </div>
                )}
              </div>

              <div className="border-t border-white/[0.08] pt-3 text-[11px] leading-relaxed text-[#B8C3C8]">
                <span className="font-medium text-white">Based on:</span>{' '}
                {insight.ruleBasis}
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
