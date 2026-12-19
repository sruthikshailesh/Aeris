import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { AirQualityView } from './components/airquality/AirQualityView';
import { WeatherBackground } from './components/background/WeatherBackground';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { ExplorerView } from './components/explorer/ExplorerView';
import { InsightsView } from './components/insights/InsightsView';
import { Header } from './components/layout/Header';
import { MobileNav } from './components/layout/MobileNav';
import { Sidebar } from './components/layout/Sidebar';
import { OverviewView } from './components/overview/OverviewView';
import { SearchOverlay } from './components/search/SearchOverlay';
import { SettingsModal } from './components/search/SettingsModal';
import { useWeatherStore, WeatherStoreProvider } from './hooks/useWeatherStore';
import { getWeatherMeta } from './utils/weatherCodes';

function AerisShell() {
  const { activeSection, forecast, preferences } = useWeatherStore();
  const [osReducedMotion, setOsReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setOsReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const reducedMotion = preferences.reducedMotion || osReducedMotion;

  const bgCondition = forecast
    ? getWeatherMeta(forecast.current.weatherCode, forecast.current.isDay).background
    : 'partly-cloudy';

  const isBrightSky =
    bgCondition === 'sunny' || bgCondition === 'partly-cloudy' || bgCondition === 'cloudy';

  useEffect(() => {
    document.documentElement.setAttribute('data-sky', isBrightSky ? 'bright' : 'moody');
  }, [isBrightSky]);

  const renderSection = () => {
    switch (activeSection) {
      case 'explorer':
        return <ExplorerView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'air-quality':
        return <AirQualityView />;
      case 'insights':
        return <InsightsView />;
      case 'overview':
      default:
        return <OverviewView />;
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden text-[#F4F6F7]">
      {/* Dynamic Atmospheric Weather Background */}
      <WeatherBackground condition={bgCondition} reducedMotion={reducedMotion} />

      {/* Foreground App Shell */}
      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1640px] gap-5 p-3 pb-24 sm:p-4 sm:pb-24 lg:p-4 lg:pb-4">
        {/* Sticky Floating Translucent Sidebar */}
        <div className="sticky top-4 hidden self-start lg:block">
          <Sidebar />
        </div>

        {/* Main Content Canvas */}
        <main className="min-w-0 flex-1 px-1 sm:px-3 lg:px-4">
          <Header />

          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {renderSection()}
            </motion.div>
          </AnimatePresence>

          {/* Subtle Footer Attribution */}
          <footer className="mt-4 border-t border-white/[0.08] py-4 text-[11px] text-[#74848B]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-[#D6DFE3]">Aeris</span>
              <span>
                Data:{' '}
                <a
                  href="https://open-meteo.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#82C9E8] hover:underline"
                >
                  Open-Meteo
                </a>{' '}
                ·{' '}
                <a
                  href="https://www.rainviewer.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#82C9E8] hover:underline"
                >
                  RainViewer
                </a>{' '}
                ·{' '}
                <a
                  href="https://www.weather.gov/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#82C9E8] hover:underline"
                >
                  NOAA / NWS
                </a>
              </span>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Navigation */}
      <MobileNav />

      {/* Overlays */}
      <SearchOverlay />
      <SettingsModal />
    </div>
  );
}

export default function App() {
  return (
    <WeatherStoreProvider>
      <AerisShell />
    </WeatherStoreProvider>
  );
}
