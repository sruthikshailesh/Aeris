import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Globe2, Loader2, Pause, Play, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  WORLD_CITIES,
  WORLD_REGIONS,
  type WorldRegion,
} from '../../data/worldCities';
import { useWeatherStore } from '../../hooks/useWeatherStore';
import { reverseGeocode } from '../../services/geocoding';
import { fetchRainViewerData } from '../../services/radar';
import type { CityLocation, RadarData, RadarFrame } from '../../types/weather';
import { formatTemp } from '../../utils/units';
import { getWeatherMeta } from '../../utils/weatherCodes';
import { ErrorState } from '../ui/ErrorState';
import { WeatherIcon } from '../ui/WeatherIcon';

type SortMode = 'name' | 'warmest' | 'coldest';

export function ExplorerView() {
  const {
    selectedCity,
    savedCities,
    recentCities,
    citySummaries,
    forecast,
    preferences,
    selectCity,
  } = useWeatherStore();

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const refLayerRef = useRef<L.TileLayer | null>(null);
  const radarLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const selectCityRef = useRef(selectCity);
  selectCityRef.current = selectCity;

  const [radarData, setRadarData] = useState<RadarData | null>(null);
  const [radarError, setRadarError] = useState<string | null>(null);
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showAllPins, setShowAllPins] = useState(true);
  const [mapZoom, setMapZoom] = useState(2);
  const [pickingCoord, setPickingCoord] = useState(false);

  const [regionFilter, setRegionFilter] = useState<'All' | WorldRegion>('All');
  const [boardQuery, setBoardQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('name');

  const loadRadar = () => {
    const controller = new AbortController();
    setRadarError(null);
    fetchRainViewerData(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setRadarData(data);
        setFrameIndex(data.past.length > 0 ? data.past.length - 1 : 0);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setRadarError(
          err instanceof Error ? err.message : 'RainViewer radar feed is unavailable.'
        );
      });
    return () => controller.abort();
  };

  useEffect(() => loadRadar(), []);

  const frames: RadarFrame[] = useMemo(
    () => (radarData ? [...radarData.past, ...radarData.nowcast] : []),
    [radarData]
  );
  const safeIdx = frames.length > 0 ? Math.min(frameIndex, frames.length - 1) : 0;
  const activeFrame = frames[safeIdx] ?? null;

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const id = window.setInterval(() => setFrameIndex((p) => (p + 1) % frames.length), 650);
    return () => window.clearInterval(id);
  }, [playing, frames.length]);

  // Initialize Leaflet map once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [22, 12],
      zoom: 2,
      minZoom: 2,
      worldCopyJump: true,
      zoomControl: true,
    });

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    map.on('zoomend', () => setMapZoom(map.getZoom()));

    map.on('click', async (ev: L.LeafletMouseEvent) => {
      const { lat, lng } = ev.latlng;
      const wrappedLng = ((((lng + 180) % 360) + 360) % 360) - 180;
      setPickingCoord(true);
      try {
        const picked = await reverseGeocode(lat, wrappedLng);
        selectCityRef.current(picked);
      } finally {
        setPickingCoord(false);
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
      baseLayerRef.current = null;
      refLayerRef.current = null;
      radarLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Swap Esri Dark / Light Gray Canvas automatically with theme toggle (both keyless, no watermarks)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (baseLayerRef.current) map.removeLayer(baseLayerRef.current);
    if (refLayerRef.current) map.removeLayer(refLayerRef.current);

    const variant = preferences.theme === 'light' ? 'Light' : 'Dark';

    baseLayerRef.current = L.tileLayer(
      `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${variant}_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
      {
        attribution:
          'Tiles &copy; Esri · Radar: <a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">RainViewer</a>',
        maxZoom: 16,
      }
    ).addTo(map);

    refLayerRef.current = L.tileLayer(
      `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${variant}_Gray_Reference/MapServer/tile/{z}/{y}/{x}`,
      {
        maxZoom: 16,
        opacity: 0.8,
        zIndex: 10,
      }
    ).addTo(map);
  }, [preferences.theme]);

  // Update live RainViewer radar layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (radarLayerRef.current) {
      map.removeLayer(radarLayerRef.current);
      radarLayerRef.current = null;
    }

    if (!radarData || !activeFrame) return;

    radarLayerRef.current = L.tileLayer(
      `${radarData.host}${activeFrame.path}/256/{z}/{x}/{y}/6/1_1.png`,
      { opacity: 0.55, zIndex: 20, maxNativeZoom: 7, maxZoom: 16 }
    ).addTo(map);
  }, [radarData, activeFrame]);

  const mapCities = useMemo(() => {
    const map = new Map<string, CityLocation>();
    if (showAllPins) WORLD_CITIES.forEach((c) => map.set(c.id, c));
    savedCities.forEach((c) => map.set(c.id, c));
    recentCities.forEach((c) => map.set(c.id, c));
    map.set(selectedCity.id, selectedCity);
    return Array.from(map.values());
  }, [showAllPins, savedCities, recentCities, selectedCity]);

  // Render flat, high-contrast zoom-aware markers
  useEffect(() => {
    const group = markersLayerRef.current;
    if (!group) return;
    group.clearLayers();

    const showLabels = mapZoom >= 4;
    const isLight = preferences.theme === 'light';
    const bg = isLight ? '#FFFFFF' : '#15191D';
    const border = isLight ? '#C2C8D0' : '#39424B';
    const text = isLight ? '#121619' : '#F2F4F6';
    const accent = isLight ? '#0B65A3' : '#63A8DC';

    mapCities.forEach((city) => {
      const isSelected = city.id === selectedCity.id;
      const summary =
        isSelected && forecast && forecast.location.id === city.id
          ? {
              temperature: forecast.current.temperature,
              weatherCode: forecast.current.weatherCode,
              isDay: forecast.current.isDay,
            }
          : citySummaries[city.id];
      const tempText = summary ? formatTemp(summary.temperature, preferences.tempUnit) : '';
      const condText = summary ? getWeatherMeta(summary.weatherCode, summary.isDay).shortLabel : '';

      const compact = !showLabels && !isSelected;

      const icon = L.divIcon({
        className: 'aeris-flat-marker',
        html: `<div style="transform:translate(-50%,-50%);white-space:nowrap;padding:${
          compact ? '2px 5px' : '3px 8px'
        };border-radius:4px;background:${
          isSelected ? accent : bg
        };border:1px solid ${
          isSelected ? accent : border
        };color:${
          isSelected ? (isLight ? '#FFFFFF' : '#0E1113') : text
        };font-family:Inter,system-ui,sans-serif;font-size:${
          compact ? '10px' : '11px'
        };font-weight:${isSelected ? 600 : 500};line-height:1.2;cursor:pointer;">${
          compact ? tempText || '•' : `${city.name}${tempText ? ` ${tempText}` : ''}`
        }</div>`,
        iconSize: [0, 0],
      });

      const marker = L.marker([city.latitude, city.longitude], {
        icon,
        zIndexOffset: isSelected ? 1000 : 0,
      });

      marker.bindTooltip(
        `${city.name}, ${city.country}${tempText ? ` · ${tempText}` : ''}${condText ? ` · ${condText}` : ''}`,
        { direction: 'top', offset: [0, -8] }
      );
      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        selectCity(city);
      });
      marker.addTo(group);
    });
  }, [mapCities, mapZoom, selectedCity.id, citySummaries, forecast, preferences.tempUnit, preferences.theme, selectCity]);

  const handleFocusCity = (city: CityLocation) => {
    selectCity(city);
    mapRef.current?.flyTo([city.latitude, city.longitude], 5, { duration: 0.7 });
  };

  const boardCities = useMemo(() => {
    const q = boardQuery.trim().toLowerCase();
    const list = WORLD_CITIES.filter((c) => {
      if (regionFilter !== 'All' && c.region !== regionFilter) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.country.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortMode === 'warmest') {
      return [...list].sort(
        (a, b) => (citySummaries[b.id]?.temperature ?? -999) - (citySummaries[a.id]?.temperature ?? -999)
      );
    }
    if (sortMode === 'coldest') {
      return [...list].sort(
        (a, b) => (citySummaries[a.id]?.temperature ?? 999) - (citySummaries[b.id]?.temperature ?? 999)
      );
    }
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [regionFilter, boardQuery, sortMode, citySummaries]);

  const activeTimeLabel = activeFrame
    ? new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        month: 'short',
        day: 'numeric',
        timeZone: forecast?.timezone || selectedCity.timezone || undefined,
      }).format(new Date(activeFrame.time * 1000))
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">Global radar and cities</h2>
          <p className="text-xs text-ink-secondary">
            Live RainViewer precipitation radar. Click any marker or any point on Earth to load its weather.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAllPins((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition ${
              showAllPins
                ? 'border-accent bg-accent-soft text-ink'
                : 'border-line bg-surface text-ink-secondary hover:text-ink'
            }`}
          >
            <Globe2 size={13} />
            World pins ({WORLD_CITIES.length})
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.flyTo([22, 12], 2, { duration: 0.7 })}
            className="rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-surface-hover"
          >
            Reset world view
          </button>
        </div>
      </div>

      {radarError && (
        <ErrorState compact title="Radar feed unavailable" message={radarError} onRetry={loadRadar} />
      )}

      <div className="relative overflow-hidden rounded-lg border border-line bg-surface">
        <div
          ref={mapContainerRef}
          className="h-[420px] w-full sm:h-[520px]"
          aria-label="Global precipitation radar map"
        />

        {pickingCoord && (
          <div className="absolute left-3 top-3 z-[400] inline-flex items-center gap-2 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs text-ink">
            <Loader2 size={13} className="animate-spin text-accent" />
            Loading clicked location…
          </div>
        )}

        {frames.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 border-t border-line bg-surface px-4 py-2.5 text-xs">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line-strong bg-bg text-ink hover:bg-surface-hover"
              aria-label={playing ? 'Pause radar' : 'Play radar'}
            >
              {playing ? <Pause size={13} /> : <Play size={13} className="ml-0.5" />}
            </button>

            <input
              type="range"
              min={0}
              max={Math.max(0, frames.length - 1)}
              value={safeIdx}
              onChange={(e) => {
                setPlaying(false);
                setFrameIndex(Number(e.target.value));
              }}
              className="h-1.5 min-w-[140px] flex-1 cursor-pointer accent-accent"
              aria-label="Radar time scrubber"
            />

            <span className="tabular font-mono text-ink-secondary">{activeTimeLabel ?? '—'}</span>
            <span className="text-ink-secondary">·</span>
            <div className="flex items-center gap-1.5 text-ink-secondary">
              <span>Light</span>
              <span
                className="inline-block h-2 w-16 rounded-sm"
                style={{ background: 'linear-gradient(90deg, #56b4e9, #f2b879, #d64c7d)' }}
                aria-hidden="true"
              />
              <span>Heavy</span>
            </div>
          </div>
        )}
      </div>

      {/* World Weather Table / Board */}
      <section className="space-y-3" aria-labelledby="world-board-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="world-board-heading" className="text-sm font-semibold text-ink">
            All monitored cities ({boardCities.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-md border border-line bg-surface px-2.5 py-1.5">
              <Search size={13} className="text-ink-secondary" />
              <input
                type="text"
                value={boardQuery}
                onChange={(e) => setBoardQuery(e.target.value)}
                placeholder="Filter city or country…"
                className="w-40 bg-transparent text-xs text-ink placeholder:text-ink-secondary focus:outline-none"
                aria-label="Filter world cities"
              />
            </div>

            <div className="flex rounded-md border border-line bg-surface p-0.5 text-xs">
              {([
                { id: 'name', label: 'A–Z' },
                { id: 'warmest', label: 'Warmest' },
                { id: 'coldest', label: 'Coldest' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortMode(opt.id)}
                  className={`rounded px-2.5 py-1 transition ${
                    sortMode === opt.id ? 'bg-surface-subtle font-medium text-ink' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="thin-scroll flex gap-1.5 overflow-x-auto pb-1">
          {WORLD_REGIONS.map((region) => (
            <button
              key={region}
              type="button"
              onClick={() => setRegionFilter(region)}
              className={`shrink-0 rounded-md border px-3 py-1 text-xs transition ${
                regionFilter === region
                  ? 'border-accent bg-accent-soft font-medium text-ink'
                  : 'border-line bg-surface text-ink-secondary hover:text-ink'
              }`}
            >
              {region}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {boardCities.map((city) => {
            const active = city.id === selectedCity.id;
            const summary =
              active && forecast && forecast.location.id === city.id
                ? {
                    temperature: forecast.current.temperature,
                    weatherCode: forecast.current.weatherCode,
                    isDay: forecast.current.isDay,
                  }
                : citySummaries[city.id];
            const meta = summary ? getWeatherMeta(summary.weatherCode, summary.isDay) : null;

            return (
              <button
                key={city.id}
                type="button"
                onClick={() => handleFocusCity(city)}
                className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition ${
                  active
                    ? 'border-accent bg-accent-soft'
                    : 'border-line bg-surface hover:bg-surface-hover'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-ink">{city.name}</div>
                  <div className="truncate text-xs text-ink-secondary">
                    {city.country}
                    {meta ? ` · ${meta.shortLabel}` : ''}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {summary && (
                    <WeatherIcon code={summary.weatherCode} isDay={summary.isDay} size={16} />
                  )}
                  <span className="tabular w-9 text-right font-mono text-sm font-medium text-ink">
                    {summary ? formatTemp(summary.temperature, preferences.tempUnit) : '—'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
