import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Cloud,
  Flame,
  Globe2,
  Layers,
  Loader2,
  MapPin,
  Pause,
  Play,
  Radar,
  Search,
  Snowflake,
  Wind,
} from 'lucide-react';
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
import { degreesToCompass, formatTemp, formatWind } from '../../utils/units';
import { getWeatherMeta } from '../../utils/weatherCodes';
import { ErrorState } from '../ui/ErrorState';
import { GlassCard } from '../ui/GlassCard';
import { WeatherIcon } from '../ui/WeatherIcon';

type MapLayerMode = 'radar' | 'clouds' | 'wind';
type SortMode = 'name' | 'warmest' | 'coldest';

function getTempDotColor(tempC?: number): string {
  if (tempC === undefined) return '#82C9E8';
  if (tempC >= 30) return '#F09D58';
  if (tempC >= 22) return '#F2B879';
  if (tempC <= 4) return '#78DCEB';
  return '#82C9E8';
}

function getWindArrowColor(kmh?: number): string {
  if (kmh === undefined) return '#82C9E8';
  if (kmh >= 30) return '#F09D58';
  if (kmh >= 15) return '#F2B879';
  return '#78DCEB';
}

function getCloudCircleStyle(pct?: number): { fill: string; stroke: string; size: number } {
  const v = pct ?? 0;
  if (v >= 75) return { fill: 'rgba(232,240,246,0.46)', stroke: 'rgba(244,248,252,0.75)', size: 34 };
  if (v >= 45) return { fill: 'rgba(182,212,232,0.34)', stroke: 'rgba(200,224,240,0.6)', size: 26 };
  if (v >= 15) return { fill: 'rgba(130,201,232,0.22)', stroke: 'rgba(130,201,232,0.45)', size: 20 };
  return { fill: 'rgba(242,184,121,0.14)', stroke: 'rgba(242,184,121,0.42)', size: 16 };
}

export function ExplorerView() {
  const {
    selectedCity,
    savedCities,
    recentCities,
    citySummaries,
    forecast,
    preferences,
    selectCity,
    setIsSearchOpen,
  } = useWeatherStore();

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const selectCityRef = useRef(selectCity);
  selectCityRef.current = selectCity;

  const [radarData, setRadarData] = useState<RadarData | null>(null);
  const [radarLoading, setRadarLoading] = useState(true);
  const [radarError, setRadarError] = useState<string | null>(null);

  const [layerMode, setLayerMode] = useState<MapLayerMode>('radar');
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const [showAllStations, setShowAllStations] = useState(true);
  const [mapZoom, setMapZoom] = useState(2);
  const [pickingCoord, setPickingCoord] = useState(false);

  // World board filters
  const [regionFilter, setRegionFilter] = useState<'All' | WorldRegion>('All');
  const [boardQuery, setBoardQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('name');

  // Fetch RainViewer real radar metadata
  const loadRadar = () => {
    const controller = new AbortController();
    setRadarLoading(true);
    setRadarError(null);
    fetchRainViewerData(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setRadarData(data);
        const pastLen = data.past.length;
        setFrameIndex(pastLen > 0 ? pastLen - 1 : 0);
        setRadarLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setRadarError(
          err instanceof Error ? err.message : 'RainViewer radar feed is currently unavailable.'
        );
        setRadarLoading(false);
      });
    return () => controller.abort();
  };

  useEffect(() => {
    return loadRadar();
  }, []);

  const frames: RadarFrame[] = useMemo(() => {
    if (!radarData) return [];
    if (layerMode === 'radar') {
      return [...radarData.past, ...radarData.nowcast];
    }
    if (layerMode === 'clouds') {
      return radarData.satellite;
    }
    return [];
  }, [radarData, layerMode]);

  const safeFrameIdx = frames.length > 0 ? Math.min(frameIndex, frames.length - 1) : 0;
  const activeFrame = frames[safeFrameIdx] ?? null;

  useEffect(() => {
    if (frames.length <= 1) setPlaying(false);
    setFrameIndex(
      frames.length > 0
        ? Math.max(
            0,
            Math.min(frames.length - 1, radarData?.past.length ? radarData.past.length - 1 : 0)
          )
        : 0
    );
  }, [layerMode, frames.length, radarData?.past.length]);

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const id = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frames.length);
    }, 650);
    return () => window.clearInterval(id);
  }, [playing, frames.length]);

  // Initialize Leaflet map in panoramic World View so users immediately see the entire planet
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

    // Native dark slate basemap (Esri World Dark Gray Canvas — keyless, no watermark)
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        attribution:
          'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ · Radar: <a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">RainViewer</a>',
        maxZoom: 16,
      }
    ).addTo(map);

    // Subtle borders & city/place reference labels above base, below radar
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 16,
        opacity: 0.78,
        zIndex: 10,
      }
    ).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    map.on('zoomend', () => {
      setMapZoom(map.getZoom());
    });

    // Click ANY point on Earth to fetch its real live weather!
    map.on('click', async (ev: L.LeafletMouseEvent) => {
      const { lat, lng } = ev.latlng;
      // Wrap longitude cleanly to [-180, 180]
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
      overlayLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Update RainViewer tile overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (overlayLayerRef.current) {
      map.removeLayer(overlayLayerRef.current);
      overlayLayerRef.current = null;
    }

    if (!radarData || !activeFrame || layerMode === 'wind') return;
    if (layerMode === 'clouds' && radarData.satellite.length === 0) return;

    const tileUrl =
      layerMode === 'radar'
        ? `${radarData.host}${activeFrame.path}/256/{z}/{x}/{y}/6/1_1.png`
        : `${radarData.host}${activeFrame.path}/256/{z}/{x}/{y}/0/0_0.png`;

    const tileLayer = L.tileLayer(tileUrl, {
      opacity: layerMode === 'radar' ? 0.62 : 0.44,
      zIndex: 20,
      maxNativeZoom: 7,
      maxZoom: 16,
    });
    tileLayer.addTo(map);
    overlayLayerRef.current = tileLayer;
  }, [radarData, activeFrame, layerMode]);

  // All markers to render on the map
  const mapCities = useMemo(() => {
    const map = new Map<string, CityLocation>();
    if (showAllStations) {
      WORLD_CITIES.forEach((c) => map.set(c.id, c));
    }
    savedCities.forEach((c) => map.set(c.id, c));
    recentCities.forEach((c) => map.set(c.id, c));
    map.set(selectedCity.id, selectedCity);
    return Array.from(map.values());
  }, [showAllStations, savedCities, recentCities, selectedCity]);

  // Render zoom-aware global city markers
  useEffect(() => {
    const group = markersLayerRef.current;
    if (!group) return;
    group.clearLayers();

    const showLabels = mapZoom >= 4;

    mapCities.forEach((city) => {
      const isSelected = city.id === selectedCity.id;
      const summary =
        isSelected && forecast && forecast.location.id === city.id
          ? {
              temperature: forecast.current.temperature,
              weatherCode: forecast.current.weatherCode,
              isDay: forecast.current.isDay,
              cloudCover: forecast.current.cloudCover,
              windSpeed: forecast.current.windSpeed,
              windDirection: forecast.current.windDirection,
            }
          : citySummaries[city.id];

      const tempText = summary ? formatTemp(summary.temperature, preferences.tempUnit) : '';
      const dotColor = isSelected ? '#F2B879' : getTempDotColor(summary?.temperature);
      const condLabel = summary
        ? getWeatherMeta(summary.weatherCode, summary.isDay).shortLabel
        : '';

      let markerHtml = '';
      let tooltipText = `${city.name}, ${city.country}${tempText ? ` · ${tempText}` : ''}${condLabel ? ` · ${condLabel}` : ''}`;

      if (layerMode === 'wind' && summary?.windSpeed !== undefined && summary?.windDirection !== undefined) {
        const arrowColor = isSelected ? '#FFFFFF' : getWindArrowColor(summary.windSpeed);
        // Meteorological wind_direction_10m is where wind blows FROM; add 180° to point where it travels TO.
        const travelDeg = (summary.windDirection + 180) % 360;
        const speedLabel = formatWind(summary.windSpeed, preferences.windUnit);
        const speedNum = Math.round(
          preferences.windUnit === 'mph' ? summary.windSpeed * 0.621371 : summary.windSpeed
        );
        markerHtml = `<div style="display:flex;align-items:center;gap:4px;transform:translate(-50%,-50%);white-space:nowrap;padding:3px 7px;border-radius:999px;background:${
          isSelected ? 'rgba(20,42,64,0.94)' : 'rgba(11,20,25,0.82)'
        };border:1px solid ${
          isSelected ? '#F2B879' : 'rgba(255,255,255,0.16)'
        };box-shadow:0 4px 12px rgba(0,0,0,0.45);backdrop-filter:blur(8px);font-family:Manrope,Inter,sans-serif;cursor:pointer;">
          <svg width="13" height="13" viewBox="0 0 16 16" style="transform:rotate(${travelDeg}deg);flex-shrink:0;" aria-hidden="true">
            <path d="M8 1.5 L12.2 12.5 L8 9.8 L3.8 12.5 Z" fill="${arrowColor}" />
          </svg>
          <span style="font-size:10px;color:#F4F6F7;font-weight:500;">${showLabels || isSelected ? `${city.name} · ${speedNum}` : speedNum}</span>
        </div>`;
        tooltipText = `${city.name}: ${speedLabel} from ${degreesToCompass(summary.windDirection)} (${Math.round(summary.windDirection)}°)`;
      } else if (layerMode === 'clouds' && summary?.cloudCover !== undefined) {
        const cStyle = getCloudCircleStyle(summary.cloudCover);
        const pct = Math.round(summary.cloudCover);
        markerHtml = `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:${cStyle.size}px;height:${cStyle.size}px;transform:translate(-50%,-50%);border-radius:999px;background:${cStyle.fill};border:1.25px solid ${
          isSelected ? '#F2B879' : cStyle.stroke
        };box-shadow:0 4px 14px rgba(0,0,0,0.28);backdrop-filter:blur(4px);font-family:Manrope,Inter,sans-serif;cursor:pointer;">
          <span style="font-size:${cStyle.size >= 26 ? '9.5px' : '8.5px'};color:#FFFFFF;font-weight:600;text-shadow:0 1px 4px rgba(0,0,0,0.65);">${pct}%</span>
        </div>`;
        tooltipText = `${city.name}: ${pct}% cloud cover · ${condLabel}`;
      } else {
        const compact = !showLabels && !isSelected;
        markerHtml = compact
          ? `<div style="display:flex;align-items:center;gap:4px;transform:translate(-50%,-50%);white-space:nowrap;padding:2px 6px;border-radius:999px;background:rgba(11,20,25,0.78);border:1px solid rgba(255,255,255,0.16);box-shadow:0 4px 12px rgba(0,0,0,0.45);backdrop-filter:blur(8px);font-family:Manrope,Inter,sans-serif;cursor:pointer;">
              <span style="width:5.5px;height:5.5px;border-radius:999px;background:${dotColor};display:inline-block;flex-shrink:0;"></span>
              ${tempText ? `<span style="font-size:10px;color:#F4F6F7;font-weight:500;">${tempText}</span>` : ''}
            </div>`
          : `<div style="display:flex;align-items:center;gap:6px;transform:translate(-50%,-50%);white-space:nowrap;padding:4px 9px;border-radius:999px;background:${
              isSelected ? 'rgba(14,24,30,0.95)' : 'rgba(14,24,30,0.78)'
            };border:1px solid ${
              isSelected ? 'rgba(242,184,121,0.9)' : 'rgba(130,201,232,0.45)'
            };box-shadow:0 8px 20px rgba(0,0,0,0.45);backdrop-filter:blur(10px);font-family:Manrope,Inter,sans-serif;cursor:pointer;">
              <span style="width:7px;height:7px;border-radius:999px;background:${dotColor};display:inline-block;flex-shrink:0;"></span>
              <span style="font-size:11px;color:#F4F6F7;font-weight:${isSelected ? 600 : 400};">${city.name}</span>
              ${tempText ? `<span style="font-size:11px;color:#AAB5BA;">${tempText}</span>` : ''}
            </div>`;
      }

      const icon = L.divIcon({
        className: 'aeris-map-marker',
        html: markerHtml,
        iconSize: [0, 0],
      });

      const marker = L.marker([city.latitude, city.longitude], {
        icon,
        zIndexOffset: isSelected ? 1000 : 0,
      });

      marker.bindTooltip(tooltipText, { direction: 'top', offset: [0, -10], opacity: 0.96 });

      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        selectCity(city);
      });
      marker.addTo(group);
    });
  }, [mapCities, mapZoom, selectedCity.id, citySummaries, forecast, layerMode, preferences.tempUnit, preferences.windUnit, selectCity]);

  const handleWorldView = () => {
    mapRef.current?.flyTo([22, 12], 2, { duration: 0.85 });
  };

  const handleFocusCity = (city: CityLocation) => {
    selectCity(city);
    mapRef.current?.flyTo([city.latitude, city.longitude], 5, { duration: 0.85 });
  };

  // Global extremes snapshot
  const globalStats = useMemo(() => {
    const withTemps = WORLD_CITIES.map((city) => ({
      city,
      summary: citySummaries[city.id],
    })).filter((x): x is { city: (typeof WORLD_CITIES)[number]; summary: NonNullable<typeof x.summary> } => Boolean(x.summary));

    if (withTemps.length === 0) return null;
    const sorted = [...withTemps].sort(
      (a, b) => b.summary.temperature - a.summary.temperature
    );
    return {
      count: withTemps.length,
      warmest: sorted[0],
      coldest: sorted[sorted.length - 1],
    };
  }, [citySummaries]);

  // Filtered & sorted World Weather Board
  const boardCities = useMemo(() => {
    const q = boardQuery.trim().toLowerCase();
    const list = WORLD_CITIES.filter((c) => {
      if (regionFilter !== 'All' && c.region !== regionFilter) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.country.toLowerCase().includes(q)) {
        return false;
      }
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

  const isNowcastFrame =
    layerMode === 'radar' && radarData ? safeFrameIdx >= radarData.past.length : false;

  const meta = forecast
    ? getWeatherMeta(forecast.current.weatherCode, forecast.current.isDay)
    : null;

  return (
    <div className="space-y-6 pb-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-light tracking-tight text-[#F4F6F7]">
            Global Weather Explorer
          </h2>
          <p className="text-xs text-[#AAB5BA]">
            Live weather across {WORLD_CITIES.length} world cities — click any marker or any point on the map
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAllStations((s) => !s)}
            className={`glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs transition ${
              showAllStations
                ? 'border-[#82C9E8]/40 bg-[#82C9E8]/15 text-[#F4F6F7]'
                : 'text-[#AAB5BA] hover:bg-white/[0.1]'
            }`}
          >
            <Globe2 size={13} className="text-[#82C9E8]" />
            All World Pins ({WORLD_CITIES.length})
          </button>

          <button
            type="button"
            onClick={handleWorldView}
            className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs text-[#F4F6F7] transition hover:bg-white/[0.12]"
          >
            World View
          </button>

          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="glass-pill inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs text-[#F4F6F7] transition hover:bg-white/[0.12]"
          >
            <Search size={13} className="text-[#82C9E8]" />
            Search any city
          </button>
        </div>
      </div>

      {radarError && (
        <ErrorState
          compact
          title="Live radar tiles temporarily unavailable"
          message={radarError}
          onRetry={loadRadar}
        />
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Map Container */}
        <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-[#0B1419] shadow-2xl xl:col-span-9">
          <div
            ref={mapContainerRef}
            className="h-[460px] w-full sm:h-[540px] lg:h-[600px]"
            aria-label="Interactive global weather radar map"
          />

          {/* Top-right Layer Switcher */}
          <div className="glass-panel absolute right-3.5 top-3.5 z-[400] flex flex-col gap-1 rounded-2xl p-1.5 sm:flex-row">
            {([
              { id: 'radar', label: 'Radar', icon: Radar },
              { id: 'clouds', label: 'Clouds', icon: Cloud },
              { id: 'wind', label: 'Wind', icon: Wind },
            ] as const).map((item) => {
              const Icon = item.icon;
              const active = layerMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLayerMode(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs transition ${
                    active
                      ? 'bg-white/[0.16] text-[#F4F6F7]'
                      : 'text-[#AAB5BA] hover:bg-white/[0.06] hover:text-[#F4F6F7]'
                  }`}
                >
                  <Icon size={13} className={active ? 'text-[#82C9E8]' : ''} />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Click-anywhere hint / loading badge — shifted clear of Leaflet zoom controls */}
          <div className="glass-panel absolute left-14 top-3.5 z-[400] flex items-center gap-2 rounded-xl px-3 py-1.5 text-[11px] text-white/90">
            {pickingCoord ? (
              <>
                <Loader2 size={12} className="animate-spin text-[#82C9E8]" />
                <span className="text-white">Resolving clicked location…</span>
              </>
            ) : (
              <span>Click anywhere on Earth to inspect live weather</span>
            )}
          </div>

          {/* Live Layer Hint */}
          {layerMode === 'clouds' && (!radarData || radarData.satellite.length === 0) && (
            <div className="glass-panel absolute bottom-4 left-3.5 z-[400] max-w-xs rounded-xl px-3 py-2 text-[11px] leading-relaxed text-white/90">
              Showing live cloud cover (%) across {WORLD_CITIES.length} stations from Open-Meteo (RainViewer satellite IR tiles are offline on the free tier).
            </div>
          )}

          {layerMode === 'wind' && (
            <div className="glass-panel absolute bottom-4 left-3.5 z-[400] max-w-xs rounded-xl px-3 py-2 text-[11px] leading-relaxed text-white/90">
              Live 10 m wind arrows pointing where wind travels to ({preferences.windUnit === 'mph' ? 'mph' : 'km/h'}) across {WORLD_CITIES.length} stations.
            </div>
          )}

          {/* Bottom Radar Timeline Controls */}
          {layerMode === 'radar' && frames.length > 0 && (
            <div className="glass-panel absolute inset-x-3.5 bottom-7 z-[400] flex flex-wrap items-center gap-3 rounded-2xl px-4 py-2.5 sm:bottom-3.5 sm:right-auto sm:max-w-lg">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#F4F6F7] transition hover:bg-white/20"
                aria-label={playing ? 'Pause radar animation' : 'Play radar animation'}
              >
                {playing ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
              </button>

              <div className="min-w-[140px] flex-1">
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, frames.length - 1)}
                  value={safeFrameIdx}
                  onChange={(e) => {
                    setPlaying(false);
                    setFrameIndex(Number(e.target.value));
                  }}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#82C9E8]"
                  aria-label="Radar timeline scrubber"
                />
                <div className="mt-1 flex items-center justify-between text-[10px] text-[#AAB5BA]">
                  <span className="aeris-tabular">{activeTimeLabel ?? '—'}</span>
                  <span className={isNowcastFrame ? 'text-[#F2B879]' : 'text-[#82C9E8]'}>
                    {isNowcastFrame ? 'Forecast' : 'Observed'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {radarLoading && (
            <div className="glass-pill absolute bottom-4 left-4 z-[400] rounded-xl px-3 py-1.5 text-[11px] text-[#AAB5BA]">
              Loading RainViewer feed…
            </div>
          )}
        </div>

        {/* Side Info, Global Snapshot & Legend */}
        <div className="space-y-4 xl:col-span-3">
          {/* Selected Location Snapshot */}
          <GlassCard className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#AAB5BA]">
                  <MapPin size={11} className="text-[#F2B879]" />
                  Active Marker
                </div>
                <h3 className="mt-1 truncate text-lg font-normal text-[#F4F6F7]">
                  {selectedCity.name}
                </h3>
                <p className="truncate text-xs text-[#AAB5BA]">{selectedCity.country}</p>
              </div>
              {forecast && (
                <WeatherIcon
                  code={forecast.current.weatherCode}
                  isDay={forecast.current.isDay}
                  size={28}
                />
              )}
            </div>

            {forecast && meta && (
              <div className="space-y-3 border-t border-white/10 pt-3">
                <div className="flex items-baseline justify-between">
                  <span className="aeris-tabular text-3xl font-extralight text-[#F4F6F7]">
                    {formatTemp(forecast.current.temperature, preferences.tempUnit)}
                  </span>
                  <span className="text-xs text-[#AAB5BA]">{meta.label}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-white/[0.04] p-2.5">
                    <div className="text-[10px] text-[#AAB5BA]">Wind</div>
                    <div className="aeris-tabular mt-0.5 text-[#F4F6F7]">
                      {formatWind(forecast.current.windSpeed, preferences.windUnit)}{' '}
                      <span className="text-[#82C9E8]">
                        {degreesToCompass(forecast.current.windDirection)}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] p-2.5">
                    <div className="text-[10px] text-[#AAB5BA]">Cloud Cover</div>
                    <div className="aeris-tabular mt-0.5 text-[#F4F6F7]">
                      {forecast.current.cloudCover}%
                    </div>
                  </div>
                </div>
              </div>
            )}
          </GlassCard>

          {/* Global Extremes Snapshot */}
          {globalStats && (
            <GlassCard className="space-y-3 p-5">
              <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.14em] text-[#AAB5BA]">
                <span>Global Extremes</span>
                <span className="text-[#82C9E8]">{globalStats.count} live</span>
              </div>

              <button
                type="button"
                onClick={() => handleFocusCity(globalStats.warmest.city)}
                className="flex w-full items-center justify-between rounded-xl border border-white/8 bg-white/[0.04] px-3 py-2.5 text-left transition hover:border-[#F2B879]/40 hover:bg-white/[0.08]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Flame size={15} className="shrink-0 text-[#F2B879]" />
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-wider text-[#AAB5BA]">Warmest</div>
                    <div className="truncate text-xs text-[#F4F6F7]">{globalStats.warmest.city.name}</div>
                  </div>
                </div>
                <span className="aeris-tabular text-lg font-light text-[#F2B879]">
                  {formatTemp(globalStats.warmest.summary.temperature, preferences.tempUnit)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleFocusCity(globalStats.coldest.city)}
                className="flex w-full items-center justify-between rounded-xl border border-white/8 bg-white/[0.04] px-3 py-2.5 text-left transition hover:border-[#78DCEB]/40 hover:bg-white/[0.08]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Snowflake size={15} className="shrink-0 text-[#78DCEB]" />
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-wider text-[#AAB5BA]">Coldest</div>
                    <div className="truncate text-xs text-[#F4F6F7]">{globalStats.coldest.city.name}</div>
                  </div>
                </div>
                <span className="aeris-tabular text-lg font-light text-[#78DCEB]">
                  {formatTemp(globalStats.coldest.summary.temperature, preferences.tempUnit)}
                </span>
              </button>
            </GlassCard>
          )}

          {/* Layer Legend */}
          <GlassCard className="space-y-3 p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#D6DFE3]">
              <Layers size={13} className="text-[#82C9E8]" />
              {layerMode === 'clouds'
                ? 'Cloud cover legend'
                : layerMode === 'wind'
                  ? 'Wind speed legend'
                  : 'Precipitation legend'}
            </div>
            {layerMode === 'radar' ? (
              <>
                <div
                  className="h-2 w-full rounded-full"
                  style={{
                    background:
                      'linear-gradient(90deg, #56b4e9 0%, #2d95c6 30%, #f2b879 65%, #e86f5a 85%, #d64c7d 100%)',
                  }}
                />
                <div className="flex justify-between text-[11px] text-[#C8D5DE]">
                  <span>Light</span>
                  <span>Moderate</span>
                  <span>Heavy</span>
                  <span>Severe</span>
                </div>
                <p className="pt-1 text-[11px] leading-relaxed text-[#B8C3C8]">
                  Live observed radar frames from RainViewer public API (max native zoom 7). Basemap &copy; Esri.
                </p>
              </>
            ) : layerMode === 'clouds' ? (
              <>
                <div
                  className="h-2 w-full rounded-full"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(242,184,121,0.45) 0%, rgba(130,201,232,0.5) 35%, rgba(182,212,232,0.75) 65%, rgba(244,248,252,0.95) 100%)',
                  }}
                />
                <div className="flex justify-between text-[11px] text-[#C8D5DE]">
                  <span>Clear</span>
                  <span>Scattered</span>
                  <span>Overcast</span>
                </div>
                <p className="pt-1 text-[11px] leading-relaxed text-[#B8C3C8]">
                  Circle size and opacity scale with live Open-Meteo cloud cover (%) at each station.
                </p>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#D6E2EB]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#78DCEB]" />
                    Light
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F2B879]" />
                    15+ km/h
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F09D58]" />
                    30+ km/h
                  </span>
                </div>
                <p className="pt-1 text-[11px] leading-relaxed text-[#B8C3C8]">
                  Live 10 m wind direction arrows and speeds from Open-Meteo across {WORLD_CITIES.length} stations.
                </p>
              </>
            )}
          </GlassCard>
        </div>
      </div>

      {/* World Weather Board — Browse every continent live */}
      <section className="space-y-4 pt-2" aria-label="World weather board">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-normal text-[#F4F6F7]">
              World Weather Board
            </h3>
            <p className="text-xs text-[#AAB5BA]">
              Live readings across {boardCities.length} major global cities · click any card to inspect full forecast
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Inline filter */}
            <div className="glass-pill flex items-center gap-2 rounded-xl px-3 py-1.5">
              <Search size={13} className="text-[#AAB5BA]" />
              <input
                type="text"
                value={boardQuery}
                onChange={(e) => setBoardQuery(e.target.value)}
                placeholder="Filter city or country…"
                className="w-36 bg-transparent text-xs text-[#F4F6F7] placeholder:text-[#74848B] focus:outline-none sm:w-44"
                aria-label="Filter world cities"
              />
            </div>

            {/* Sort toggle */}
            <div className="glass-pill flex rounded-xl p-1 text-[11px]">
              {([
                { id: 'name', label: 'A–Z' },
                { id: 'warmest', label: 'Warmest' },
                { id: 'coldest', label: 'Coldest' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortMode(opt.id)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    sortMode === opt.id
                      ? 'bg-white/[0.18] font-medium text-white'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Continent Filter Pills */}
        <div className="aeris-scroll flex gap-2 overflow-x-auto pb-1">
          {WORLD_REGIONS.map((region) => {
            const active = regionFilter === region;
            return (
              <button
                key={region}
                type="button"
                onClick={() => setRegionFilter(region)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs transition ${
                  active
                    ? 'border-[#82C9E8]/60 bg-[#0C1D2E]/75 font-medium text-white'
                    : 'border-white/18 bg-[#0C1D2E]/48 text-white/85 hover:bg-[#0C1D2E]/68 hover:text-white'
                }`}
              >
                {region}
              </button>
            );
          })}
        </div>

        {/* Global Cities Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {boardCities.map((city) => {
            const summary = citySummaries[city.id];
            const active = city.id === selectedCity.id;
            const cityMeta = summary
              ? getWeatherMeta(summary.weatherCode, summary.isDay)
              : null;

            return (
              <button
                key={city.id}
                type="button"
                onClick={() => handleFocusCity(city)}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'glass-card border-[#F2B879]/50 bg-white/[0.12]'
                    : 'glass-card glass-card-hover'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-normal text-[#F4F6F7]">
                    {city.name}
                  </div>
                  <div className="truncate text-[11px] text-[#AAB5BA]">
                    {city.country} · {city.region}
                  </div>
                  <div className="mt-1 text-[10px] text-[#82C9E8]">
                    {cityMeta ? cityMeta.shortLabel : 'Loading…'}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  {summary && (
                    <WeatherIcon
                      code={summary.weatherCode}
                      isDay={summary.isDay}
                      size={18}
                    />
                  )}
                  <span className="aeris-tabular text-2xl font-extralight text-[#F4F6F7]">
                    {summary
                      ? formatTemp(summary.temperature, preferences.tempUnit)
                      : '—'}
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
