import type L from 'leaflet';
import { useEffect, useRef } from 'react';
import type { CityLocation, CityQuickSummary } from '../../types/weather';

interface CloudCanvasOverlayProps {
  map: L.Map | null;
  cities: CityLocation[];
  summaries: Record<string, CityQuickSummary>;
  active: boolean;
}

interface CloudPuff {
  lat: number;
  lon: number;
  radiusPx: number;
  cover: number; // 0..1
  driftU: number; // gentle eastward drift (deg/sec)
  driftV: number; // gentle northward drift (deg/sec)
  aspect: number;
  phase: number;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Generates soft, volumetric, slowly hovering cloud blankets directly from real live
 * Open-Meteo cloud_cover (%) and wind vectors across the 65 global stations.
 */
export function CloudCanvasOverlay({
  map,
  cities,
  summaries,
  active,
}: CloudCanvasOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!map || !canvas || !active) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Pre-bake one silky soft radial cloud puff sprite for ultra-fast 60fps compositing
    const sprite = document.createElement('canvas');
    sprite.width = 160;
    sprite.height = 160;
    const sctx = sprite.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(80, 80, 4, 80, 80, 78);
      grad.addColorStop(0, 'rgba(244, 248, 252, 0.42)');
      grad.addColorStop(0.32, 'rgba(218, 232, 244, 0.28)');
      grad.addColorStop(0.65, 'rgba(176, 204, 224, 0.11)');
      grad.addColorStop(1, 'rgba(150, 185, 210, 0)');
      sctx.fillStyle = grad;
      sctx.beginPath();
      sctx.arc(80, 80, 78, 0, Math.PI * 2);
      sctx.fill();
    }

    // Spawn layered volumetric cloud clusters around stations that actually have cloud cover
    const puffs: CloudPuff[] = [];
    let idx = 1;
    cities.forEach((c) => {
      const s = summaries[c.id];
      if (!s || s.cloudCover === undefined || s.cloudCover < 12) return;
      const cover = Math.min(1, s.cloudCover / 100);
      const count = Math.round(4 + cover * 8);

      const windRad =
        s.windDirection !== undefined
          ? (((s.windDirection + 180) % 360) * Math.PI) / 180
          : Math.PI / 2;
      const windSpd = Math.min(35, Math.max(4, s.windSpeed ?? 10));

      for (let i = 0; i < count; i++) {
        const r1 = seededRand(idx++);
        const r2 = seededRand(idx++);
        const r3 = seededRand(idx++);
        const r4 = seededRand(idx++);
        const spreadLat = (r1 - 0.5) * (5.5 + cover * 8);
        const spreadLon = (r2 - 0.5) * (7.5 + cover * 12);
        puffs.push({
          lat: c.latitude + spreadLat,
          lon: c.longitude + spreadLon,
          radiusPx: 26 + r3 * 42 + cover * 22,
          cover,
          driftU: Math.sin(windRad) * windSpd * 0.02,
          driftV: Math.cos(windRad) * windSpd * 0.012,
          aspect: 1.25 + r4 * 0.65,
          phase: r1 * Math.PI * 2,
        });
      }
    });

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;

    const resize = () => {
      const size = map.getSize();
      width = size.x;
      height = size.y;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    map.on('resize', resize);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const startTime = performance.now();
    let rafId = 0;

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const elapsedSec = (now - startTime) / 1000;
      const zoomScale = 1 + Math.max(0, map.getZoom() - 2) * 0.28;

      for (let i = 0; i < puffs.length; i++) {
        const p = puffs[i];
        // Gentle oscillating hover drift (never leaves the station region!)
        const wobbleLon = Math.sin(elapsedSec * 0.22 + p.phase) * 1.15 + Math.sin(elapsedSec * 0.08 + p.phase) * p.driftU * 4;
        const wobbleLat = Math.cos(elapsedSec * 0.18 + p.phase) * 0.65 + Math.cos(elapsedSec * 0.08 + p.phase) * p.driftV * 4;

        const pt = map.latLngToContainerPoint([p.lat + wobbleLat, p.lon + wobbleLon]);
        const rx = p.radiusPx * zoomScale * p.aspect;
        const ry = p.radiusPx * zoomScale;

        if (pt.x + rx < 0 || pt.x - rx > width || pt.y + ry < 0 || pt.y - ry > height) {
          continue;
        }

        ctx.globalAlpha = 0.36 + p.cover * 0.42;
        ctx.drawImage(sprite, pt.x - rx, pt.y - ry, rx * 2, ry * 2);
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      map.off('resize', resize);
      ctx.clearRect(0, 0, width, height);
    };
  }, [map, cities, summaries, active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[310]"
      aria-hidden="true"
    />
  );
}
