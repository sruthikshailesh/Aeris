import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Cloud,
  Info,
  Layers,
  MapPin,
  Pause,
  Play,
  Radar,
  Search,
  Wind,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useWeatherStore } from '../../hooks/useWeatherStore';
import { fetchRainViewerData } from '../../services/radar';
import type { RadarData, RadarFrame } from '../../types/weather';
import { degreesToCompass, formatTemp, formatWind } from '../../utils/units';
import { getWeatherMeta } from '../../utils/weatherCodes';
import { ErrorState } from '../ui/ErrorState';
import { GlassCard } from '../ui/GlassCard';
import { WeatherIcon } from '../ui/WeatherIcon';

type MapLayerMode = 'radar' | 'clouds' | 'wind';

export function ExplorerView() {
  const {
    selectedCity,
    savedCities,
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

  const [radarData, setRadarData] = useState<RadarData | null>(null);
  const [radarLoading, setRadarLoading] = useState(true);
  const [radarError, setRadarError] = useState<string | null>(null);

  const [layerMode, setLayerMode] = useState<MapLayerMode>('radar');
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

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

  // Stop playing cleanly when switching to a layer without frames
  useEffect(() => {
    if (frames.length <= 1) setPlaying(false);
    setFrameIndex(frames.length > 0 ? Math.max(0, Math.min(frames.length - 1, radarData?.past.length ? radarData.past.length - 1 : 0)) : 0);
  }, [layerMode, frames.length, radarData?.past.length]);

  // Playback timer
  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const id = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frames.length);
    }, 650);
    return () => window.clearInterval(id);
  }, [playing, frames.length]);

  // Initialize Leaflet map once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [selectedCity.latitude, selectedCity.longitude],
      zoom: 6,
      zoomControl: true,
      worldCopyJump: true,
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

    // Subtle borders & city/place reference labels rendered above base, below radar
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

    return () => {
      map.remove();
      mapRef.current = null;
      overlayLayerRef.current = null;
      markersLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fly to selected city when it changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo([selectedCity.latitude, selectedCity.longitude], Math.max(map.getZoom(), 6), {
      duration: 0.9,
    });
  }, [selectedCity.latitude, selectedCity.longitude]);

  // Update RainViewer tile overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (overlayLayerRef.current) {
      map.removeLayer(overlayLayerRef.current);
      overlayLayerRef.current = null;
    }

    if (!radarData || !activeFrame || layerMode === 'wind') return;

    const tileUrl =
      layerMode === 'radar'
        ? `${radarData.host}${activeFrame.path}/256/{z}/{x}/{y}/6/1_1.png`
        : `${radarData.host}${activeFrame.path}/256/{z}/{x}/{y}/0/0_0.png`;

    const tileLayer = L.tileLayer(tileUrl, {
      opacity: layerMode === 'radar' ? 0.62 : 0.45,
      zIndex: 20,
      maxNativeZoom: 7,
      maxZoom: 18,
    });
    tileLayer.addTo(map);
    overlayLayerRef.current = tileLayer;
  }, [radarData, activeFrame, layerMode]);

  // Render city markers
  useEffect(() => {
    const group = markersLayerRef.current;
    if (!group) return;
    group.clearLayers();

    const cityMap = new Map(savedCities.map((c) => [c.id, c]));
    cityMap.set(selectedCity.id, selectedCity);

    cityMap.forEach((city) => {
      const isSelected = city.id === selectedCity.id;
      const summary = citySummaries[city.id];
      const tempText = summary
        ? formatTemp(summary.temperature, preferences.tempUnit)
        : '';

      const icon = L.divIcon({
        className: 'aeris-map-marker',
        html: `<div style="display:flex;align-items:center;gap:6px;transform:translate(-50%,-50%);white-space:nowrap;padding:4px 9px;border-radius:999px;background:${
          isSelected ? 'rgba(14,24,30,0.92)' : 'rgba(14,24,30,0.74)'
        };border:1px solid ${
          isSelected ? 'rgba(242,184,121,0.85)' : 'rgba(130,201,232,0.45)'
        };box-shadow:0 8px 20px rgba(0,0,0,0.4);backdrop-filter:blur(10px);font-family:Manrope,Inter,sans-serif;">
          <span style="width:7px;height:7px;border-radius:999px;background:${
            isSelected ? '#F2B879' : '#82C9E8'
          };display:inline-block;"></span>
          <span style="font-size:11px;color:#F4F6F7;font-weight:${isSelected ? 500 : 400};">${city.name}</span>
          ${
            tempText
              ? `<span style="font-size:11px;color:#AAB5BA;">${tempText}</span>`
              : ''
          }
        </div>`,
        iconSize: [0, 0],
      });

      const marker = L.marker([city.latitude, city.longitude], { icon });
      marker.on('click', () => selectCity(city));
      marker.addTo(group);
    });
  }, [savedCities, selectedCity, citySummaries, preferences.tempUnit, selectCity]);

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
    <div className="space-y-5 pb-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-light tracking-tight text-[#F4F6F7]">
            Weather Explorer
          </h2>
          <p className="text-xs text-[#AAB5BA]">
            Interactive precipitation radar and infrared cloud satellite imagery
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          className="glass-pill inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs text-[#F4F6F7] transition hover:bg-white/[0.12]"
        >
          <Search size={13} className="text-[#82C9E8]" />
          Jump to city
        </button>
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
            aria-label="Interactive weather radar map"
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

          {/* Honest Wind Layer Unavailable Banner */}
          {layerMode === 'wind' && (
            <div className="glass-panel absolute left-3.5 top-3.5 z-[400] max-w-xs rounded-2xl p-3.5 text-xs">
              <div className="flex items-center gap-2 font-medium text-[#F2B879]">
                <Info size={14} />
                Wind Vector Layer Unavailable
              </div>
              <p className="mt-1.5 leading-relaxed text-[#AAB5BA]">
                Free open tile providers do not supply animated global wind particle tiles. Live station wind telemetry for {selectedCity.name} is displayed in the side panel instead of a synthetic overlay.
              </p>
            </div>
          )}

          {/* Bottom Radar Timeline Controls */}
          {layerMode !== 'wind' && frames.length > 0 && (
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
                    {layerMode === 'clouds'
                      ? 'IR Satellite'
                      : isNowcastFrame
                        ? 'Forecast'
                        : 'Observed'}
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

        {/* Side Info & Legend */}
        <div className="space-y-4 xl:col-span-3">
          {/* Selected Location Snapshot */}
          <GlassCard className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#74848B]">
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
                    <div className="text-[10px] text-[#74848B]">Wind</div>
                    <div className="aeris-tabular mt-0.5 text-[#F4F6F7]">
                      {formatWind(forecast.current.windSpeed, preferences.windUnit)}{' '}
                      <span className="text-[#82C9E8]">
                        {degreesToCompass(forecast.current.windDirection)}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] p-2.5">
                    <div className="text-[10px] text-[#74848B]">Cloud Cover</div>
                    <div className="aeris-tabular mt-0.5 text-[#F4F6F7]">
                      {forecast.current.cloudCover}%
                    </div>
                  </div>
                </div>
              </div>
            )}
          </GlassCard>

          {/* Radar Legend */}
          <GlassCard className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#AAB5BA]">
              <Layers size={13} className="text-[#82C9E8]" />
              {layerMode === 'clouds' ? 'Cloud IR Legend' : 'Precipitation Legend'}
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
                <div className="flex justify-between text-[10px] text-[#AAB5BA]">
                  <span>Light</span>
                  <span>Moderate</span>
                  <span>Heavy</span>
                  <span>Severe</span>
                </div>
              </>
            ) : layerMode === 'clouds' ? (
              <>
                <div
                  className="h-2 w-full rounded-full"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(130,201,232,0.18) 0%, rgba(170,181,186,0.55) 50%, rgba(244,246,247,0.92) 100%)',
                  }}
                />
                <div className="flex justify-between text-[10px] text-[#AAB5BA]">
                  <span>Thin</span>
                  <span>Mid-level</span>
                  <span>Dense Top</span>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#74848B]">
                Live gridded wind vector tiles are not bundled in this free open-data stack.
              </p>
            )}
            <p className="pt-1 text-[10px] leading-relaxed text-[#AAB5BA]">
              Imagery sourced live from RainViewer public API (tiles max native zoom 7). Basemap &copy; Esri Dark Gray Canvas.
            </p>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
