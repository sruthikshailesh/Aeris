import { useWeatherStore } from '../../hooks/useWeatherStore';
import { ErrorState } from '../ui/ErrorState';
import { DashboardSkeleton } from '../ui/Skeleton';
import { HeroSection } from './HeroSection';
import { HourlyForecast } from './HourlyForecast';
import { RecentLocations } from './RecentLocations';
import { SevenDayForecast } from './SevenDayForecast';
import { WeatherMetrics } from './WeatherMetrics';

export function OverviewView() {
  const { forecast, forecastLoading, forecastError, preferences, refreshAll } =
    useWeatherStore();

  if (forecastLoading && !forecast) {
    return <DashboardSkeleton />;
  }

  if (forecastError && !forecast) {
    return (
      <ErrorState
        title="Unable to load live weather forecast"
        message={forecastError}
        onRetry={refreshAll}
      />
    );
  }

  if (!forecast) return null;

  return (
    <div className="space-y-7 pb-8">
      {/* Top Hero + Recent Locations */}
      <div className="grid grid-cols-1 items-end gap-8 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <HeroSection forecast={forecast} preferences={preferences} />
        </div>
        <div className="xl:col-span-5">
          <RecentLocations />
        </div>
      </div>

      {/* Hourly Timeline */}
      <HourlyForecast forecast={forecast} preferences={preferences} />

      {/* Smooth Interactive 7-Day Curve */}
      <SevenDayForecast forecast={forecast} preferences={preferences} />

      {/* Detailed Atmospheric Metrics */}
      <WeatherMetrics forecast={forecast} preferences={preferences} />
    </div>
  );
}
