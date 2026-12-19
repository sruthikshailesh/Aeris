import { useWeatherStore } from '../../hooks/useWeatherStore';
import { ErrorState } from '../ui/ErrorState';
import { DashboardSkeleton } from '../ui/Skeleton';
import { HeroSection } from './HeroSection';
import { HourlyForecast } from './HourlyForecast';
import { SevenDayForecast } from './SevenDayForecast';
import { WeatherMetrics } from './WeatherMetrics';

export function OverviewView() {
  const {
    forecast,
    forecastLoading,
    forecastError,
    alerts,
    preferences,
    refreshAll,
    setActiveSection,
  } = useWeatherStore();

  if (forecastLoading && !forecast) {
    return <DashboardSkeleton />;
  }

  if (forecastError && !forecast) {
    return (
      <ErrorState
        title="Unable to load weather forecast"
        message={forecastError}
        onRetry={refreshAll}
      />
    );
  }

  if (!forecast) return null;

  return (
    <div className="space-y-8 pb-8">
      <HeroSection
        forecast={forecast}
        preferences={preferences}
        alerts={alerts}
        onOpenAlerts={() => setActiveSection('air-quality')}
      />
      <HourlyForecast forecast={forecast} preferences={preferences} />
      <SevenDayForecast forecast={forecast} preferences={preferences} />
      <WeatherMetrics forecast={forecast} preferences={preferences} />
    </div>
  );
}
