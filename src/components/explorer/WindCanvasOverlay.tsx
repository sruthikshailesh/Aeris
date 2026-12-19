import type L from 'leaflet';
import { useEffect, useRef } from 'react';
import type { CityLocation, CityQuickSummary } from '../../types/weather';

interface WindCanvasOverlayProps {
  map: L.Map | null;
  cities: CityLocation[];
  summaries: Record<string, CityQuickSummary>;
  active: boolean;
}

interface StationVec {
  lat: number;
  lon: number;
  u: number; // eastward velocity (km/h)
  v: number; // northward velocity (km/h)
}

interface Particle {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

function getWindColor(speedKmh: number): string {
  if (speedKmh >= 34) return 'rgba(240, 157, 88, 0.92)';
  if (speedKmh >= 22) return 'rgba(242, 198, 128, 0.88)';
  if (speedKmh >= 12) return 'rgba(130, 214, 240, 0.82)';
  return 'rgba(120, 220, 235, 0.64)';
}

/**
 * Inverse-distance-weighted interpolation of live Open-Meteo station wind vectors
 * onto any `(lat, lon)` coordinate on the map.
 */
function sampleWindField(
  lat: number,
  lon: number,
  stations: StationVec[]
): { u: number; v: number; speed: number } {
  let wSum = 0;
  let uSum = 0;
  let vSum = 0;

  for (let i = 0; i < stations.length; i++) {
    const s = stations[i];
    let dLon = Math.abs(lon - s.lon);
    if (dLon > 180) dLon = 360 - dLon;
    const dLat = lat - s.lat;
    const distSq = dLat * dLat + dLon * dLon + 18; // soft smoothing radius prevents bullseyes
    const w = 1 / (distSq * Math.sqrt(distSq));
    wSum += w;
    uSum += s.u * w;
    vSum += s.v * w;
  }

  if (wSum === 0) return { u: 0, v: 0, speed: 0 };
  const u = uSum / wSum;
  const v = vSum / wSum;
  return { u, v, speed: Math.hypot(u, v) };
}

/**
 * Windy-style animated HTML5 canvas wind streamline overlay synced to Leaflet pan/zoom.
 */
export function WindCanvasOverlay({
  map,
  cities,
  summaries,
  active,
}: WindCanvasOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!map || !canvas || !active) return;

    const stations: StationVec[] = [];
    cities.forEach((c) => {
      const s = summaries[c.id];
      if (!s || s.windSpeed === undefined || s.windDirection === undefined) return;
      // Meteorological wind direction is where wind blows FROM; add 180° to get travel bearing.
      const rad = (((s.windDirection + 180) % 360) * Math.PI) / 180;
      const spd = Math.max(2, s.windSpeed);
      stations.push({
        lat: c.latitude,
        lon: c.longitude,
        u: Math.sin(rad) * spd,
        v: Math.cos(rad) * spd,
      });
    });

    if (stations.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;

    const PARTICLE_COUNT = 680;
    const particles: Particle[] = [];

    const spawn = (p: Particle) => {
      p.x = Math.random() * width;
      p.y = Math.random() * height;
      p.age = 0;
      p.maxAge = 45 + Math.floor(Math.random() * 65);
    };

    const resizeAndReset = () => {
      const size = map.getSize();
      width = size.x;
      height = size.y;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      particles.length = 0;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p: Particle = { x: 0, y: 0, age: 0, maxAge: 80 };
        spawn(p);
        p.age = Math.floor(Math.random() * p.maxAge);
        particles.push(p);
      }
    };

    resizeAndReset();

    const clearOnMove = () => {
      ctx.clearRect(0, 0, width, height);
    };

    map.on('resize', resizeAndReset);
    map.on('movestart', clearOnMove);
    map.on('zoomstart', clearOnMove);
    map.on('moveend', resizeAndReset);
    map.on('zoomend', resizeAndReset);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const step = () => {
      // Gently fade previous frame to create silky flowing wind tails
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.94)';
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';

      const zoom = map.getZoom();
      const speedScale = 0.085 + Math.max(0, zoom - 2) * 0.018;

      ctx.lineWidth = zoom >= 4 ? 1.55 : 1.25;
      ctx.lineCap = 'round';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (
          p.age >= p.maxAge ||
          p.x < -10 ||
          p.x > width + 10 ||
          p.y < -10 ||
          p.y > height + 10
        ) {
          spawn(p);
          continue;
        }

        const ll = map.containerPointToLatLng([p.x, p.y]);
        const wrappedLng = ((((ll.lng + 180) % 360) + 360) % 360) - 180;
        const vec = sampleWindField(ll.lat, wrappedLng, stations);

        // Subtle organic turbulence so streamlines curve fluidly instead of looking robotic
        const nx = p.x + vec.u * speedScale;
        const ny = p.y - vec.v * speedScale; // canvas Y points downward

        ctx.beginPath();
        ctx.strokeStyle = getWindColor(vec.speed);
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        p.x = nx;
        p.y = ny;
        p.age += 1;
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(step);
      }
    };

    // Draw initial burst if reduced motion is enabled so flow lines remain immediately visible
    if (reducedMotion) {
      for (let k = 0; k < 18; k++) step();
    } else {
      rafId = requestAnimationFrame(step);
    }

    return () => {
      cancelAnimationFrame(rafId);
      map.off('resize', resizeAndReset);
      map.off('movestart', clearOnMove);
      map.off('zoomstart', clearOnMove);
      map.off('moveend', resizeAndReset);
      map.off('zoomend', resizeAndReset);
      ctx.clearRect(0, 0, width, height);
    };
  }, [map, cities, summaries, active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[320]"
      aria-hidden="true"
    />
  );
}
