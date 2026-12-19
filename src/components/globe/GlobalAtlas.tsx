import { ArrowUpRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import type { CityLocation, CityQuickSummary, TempUnit } from '../../types/weather';
import { formatTemp } from '../../utils/units';

interface GlobalAtlasProps {
  cities: CityLocation[];
  selectedCity: CityLocation;
  citySummaries: Record<string, CityQuickSummary>;
  tempUnit: TempUnit;
  onSelectCity: (city: CityLocation) => void;
  onOpenExplorer: () => void;
}

const W = 240;
const H = 122;

/** Equirectangular projection clipped cleanly to omit Antarctica clutter. */
function project(lon: number, lat: number): [number, number] {
  const x = ((lon + 180) / 360) * W;
  const clampedLat = Math.max(-58, Math.min(82, lat));
  const y = ((82 - clampedLat) / (82 - -58)) * H;
  return [x, y];
}

function ringToPath(ring: number[][]): string {
  if (ring.length === 0) return '';
  let d = '';
  let prevLon = ring[0][0];
  for (let i = 0; i < ring.length; i++) {
    const [lon, lat] = ring[i];
    const [x, y] = project(lon, lat);
    // Avoid horizontal wrap-around streaks across the antimeridian
    const jumped = i > 0 && Math.abs(lon - prevLon) > 180;
    d += `${i === 0 || jumped ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    prevLon = lon;
  }
  return `${d}Z`;
}

function buildWorldPath(): string {
  const topo = countriesAtlas as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const geo = feature(topo, topo.objects.countries);
  const parts: string[] = [];

  for (const f of geo.features) {
    // Skip Antarctica (ISO 010) for balanced cartographic framing
    if (String(f.id) === '010') continue;
    const geom = f.geometry;
    if (!geom) continue;
    if (geom.type === 'Polygon') {
      for (const ring of geom.coordinates) {
        parts.push(ringToPath(ring));
      }
    } else if (geom.type === 'MultiPolygon') {
      for (const poly of geom.coordinates) {
        for (const ring of poly) {
          parts.push(ringToPath(ring));
        }
      }
    }
  }
  return parts.join('');
}

function getPinColor(tempC?: number): string {
  if (tempC === undefined) return '#A9D6EC';
  if (tempC >= 26) return '#F5BC7A';
  if (tempC <= 7) return '#7EDCF0';
  return '#A9D6EC';
}

/**
 * Razor-sharp vector world atlas rendered from real Natural Earth / world-atlas
 * country boundaries with interactive live temperature pins.
 */
export function GlobalAtlas({
  cities,
  selectedCity,
  citySummaries,
  tempUnit,
  onSelectCity,
  onOpenExplorer,
}: GlobalAtlasProps) {
  const [hovered, setHovered] = useState<CityLocation | null>(null);
  const landPath = useMemo(() => buildWorldPath(), []);

  const uniqueCities = useMemo(() => {
    const map = new Map<string, CityLocation>();
    cities.forEach((c) => map.set(c.id, c));
    map.set(selectedCity.id, selectedCity);
    return Array.from(map.values());
  }, [cities, selectedCity]);

  const activeInfo = hovered ?? selectedCity;
  const activeSummary = citySummaries[activeInfo.id];

  return (
    <div className="overflow-hidden rounded-2xl border border-white/14 bg-[#0B1926]/55">
      {/* Top micro header */}
      <div className="flex items-center justify-between px-3 pb-1 pt-2.5">
        <span className="text-[11px] font-medium text-[#D6E2EB]">World atlas</span>
        <button
          type="button"
          onClick={onOpenExplorer}
          className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#8ECBEA] transition hover:text-white"
        >
          Map
          <ArrowUpRight size={11} />
        </button>
      </div>

      {/* Crisp real-geography vector map */}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full px-1.5"
        role="img"
        aria-label="Interactive world weather map"
      >
        {/* Subtle equirectangular graticule */}
        {[30, 60, 90].map((y) => (
          <line
            key={`h-${y}`}
            x1="0"
            x2={W}
            y1={y}
            y2={y}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="0.5"
          />
        ))}
        {[60, 120, 180].map((x) => (
          <line
            key={`v-${x}`}
            x1={x}
            x2={x}
            y1="0"
            y2={H}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="0.5"
          />
        ))}

        {/* Accurate Natural Earth landmasses */}
        <path
          d={landPath}
          fill="rgba(220, 236, 248, 0.22)"
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth="0.3"
        />

        {/* Global city live markers */}
        {uniqueCities.map((city) => {
          const [x, y] = project(city.longitude, city.latitude);
          const isSelected = city.id === selectedCity.id;
          const isHovered = hovered?.id === city.id;
          const tempC = citySummaries[city.id]?.temperature;
          const color = isSelected ? '#F5BC7A' : getPinColor(tempC);

          return (
            <g
              key={city.id}
              onClick={() => onSelectCity(city)}
              onMouseEnter={() => setHovered(city)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
              role="button"
              aria-label={`Select ${city.name}`}
            >
              {/* Bigger touch/click target */}
              <circle cx={x} cy={y} r="5" fill="transparent" />
              {isSelected && (
                <circle cx={x} cy={y} r="4.8" fill="rgba(245, 188, 122, 0.28)" />
              )}
              <circle
                cx={x}
                cy={y}
                r={isSelected ? 2.5 : isHovered ? 2.3 : 1.45}
                fill={color}
                stroke={isSelected || isHovered ? '#0B1926' : 'none'}
                strokeWidth="0.6"
              />
            </g>
          );
        })}
      </svg>

      {/* Clean status footer */}
      <div className="flex items-center justify-between border-t border-white/10 px-3 py-2 text-[11px]">
        <span className="truncate font-medium text-[#F4F6F7]">{activeInfo.name}</span>
        <span className="aeris-tabular shrink-0 font-normal text-[#C8D5DE]">
          {activeSummary ? formatTemp(activeSummary.temperature, tempUnit) : `${uniqueCities.length} cities`}
        </span>
      </div>
    </div>
  );
}
