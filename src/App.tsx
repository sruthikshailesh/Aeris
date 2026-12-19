import { AirQualityView } from './components/airquality/AirQualityView';
import { ForecastView } from './components/forecast/ForecastView';
import { Header } from './components/layout/Header';
import { MobileNav } from './components/layout/MobileNav';
import { Sidebar } from './components/layout/Sidebar';
import { OverviewView } from './components/overview/OverviewView';
import { SearchOverlay } from './components/search/SearchOverlay';
import { SettingsModal } from './components/search/SettingsModal';
import { useWeatherStore, WeatherStoreProvider } from './hooks/useWeatherStore';

function AerisShell() {
  const { activeSection } = useWeatherStore();

  const renderSection = () => {
    switch (activeSection) {
      case 'forecast':
        return <ForecastView />;
      case 'air-quality':
        return <AirQualityView />;
      case 'overview':
      default:
        return <OverviewView />;
    }
  };

  return (
    <div className="min-h-screen bg-bg text-ink">
      <div className="mx-auto flex min-h-screen max-w-[1280px] gap-6 px-4 py-5 pb-24 sm:px-6 lg:py-8 lg:pb-10">
        <Sidebar />

        <main className="min-w-0 flex-1 space-y-6">
          <Header />
          {renderSection()}

          <footer className="border-t border-line pt-4 text-xs text-ink-secondary">
            Data:{' '}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
              Open-Meteo
            </a>
            {' · '}
            <a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
              RainViewer
            </a>
            {' · '}
            <a href="https://www.weather.gov/" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
              NOAA / NWS
            </a>
          </footer>
        </main>
      </div>

      <MobileNav />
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
