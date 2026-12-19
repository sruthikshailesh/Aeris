import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { WeatherConditionKey } from '../../types/weather';

interface WeatherBackgroundProps {
  condition: WeatherConditionKey;
  reducedMotion?: boolean;
}

const BG_ASSETS: Record<WeatherConditionKey, string> = {
  sunny: '/backgrounds/sunny.jpg',
  'partly-cloudy': '/backgrounds/partly-cloudy.jpg',
  cloudy: '/backgrounds/cloudy.jpg',
  rainy: '/backgrounds/rainy.jpg',
  thunderstorm: '/backgrounds/thunderstorm.jpg',
  snow: '/backgrounds/snow.jpg',
  night: '/backgrounds/night.jpg',
};

/**
 * Tailored atmospheric scrims per weather mood.
 * Bright daytime skies keep their natural blue/silver vibrancy — only a gentle
 * edge scrim protects text legibility instead of darkening the entire sky.
 */
const TINT_OVERLAYS: Record<WeatherConditionKey, string> = {
  sunny:
    'linear-gradient(125deg, rgba(10, 38, 72, 0.34) 0%, rgba(16, 56, 98, 0.12) 48%, rgba(255, 248, 232, 0.04) 100%)',
  'partly-cloudy':
    'linear-gradient(125deg, rgba(12, 34, 62, 0.38) 0%, rgba(18, 46, 78, 0.14) 50%, rgba(255, 255, 255, 0.03) 100%)',
  cloudy:
    'linear-gradient(125deg, rgba(22, 34, 46, 0.48) 0%, rgba(30, 44, 58, 0.28) 55%, rgba(24, 36, 48, 0.24) 100%)',
  rainy:
    'radial-gradient(ellipse 75% 65% at 76% 30%, rgba(120,220,235,0.08) 0%, transparent 65%), linear-gradient(125deg, rgba(11,20,25,0.68) 0%, rgba(18,28,35,0.44) 55%, rgba(11,20,25,0.5) 100%)',
  thunderstorm:
    'radial-gradient(ellipse 65% 60% at 85% 32%, rgba(120,220,235,0.1) 0%, transparent 60%), linear-gradient(125deg, rgba(8,14,19,0.74) 0%, rgba(14,22,28,0.48) 55%, rgba(9,16,22,0.58) 100%)',
  snow:
    'radial-gradient(ellipse 75% 65% at 82% 24%, rgba(220,235,244,0.1) 0%, transparent 60%), linear-gradient(125deg, rgba(14,24,34,0.62) 0%, rgba(22,36,48,0.38) 55%, rgba(12,22,32,0.44) 100%)',
  night:
    'radial-gradient(ellipse 70% 60% at 78% 22%, rgba(130,201,232,0.08) 0%, transparent 65%), linear-gradient(135deg, rgba(7,13,18,0.68) 0%, rgba(11,20,25,0.38) 55%, rgba(11,20,25,0.48) 100%)',
};

function RainOverlay() {
  const drops = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        id: i,
        left: `${(i * 3.3 + (i % 5) * 1.4) % 100}%`,
        height: 44 + (i % 4) * 18,
        duration: 1.15 + (i % 7) * 0.14,
        delay: -(i * 0.27),
        opacity: 0.12 + (i % 4) * 0.06,
      })),
    []
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {drops.map((d) => (
        <span
          key={d.id}
          className="rain-streak absolute top-0 w-px rounded-full bg-gradient-to-b from-transparent via-[#9FD6EE] to-transparent"
          style={{
            left: d.left,
            height: `${d.height}px`,
            opacity: d.opacity,
            animationDuration: `${d.duration}s`,
            animationDelay: `${d.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

function SnowOverlay() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        id: i,
        left: `${(i * 3.8 + (i % 6) * 2.1) % 100}%`,
        size: 2 + (i % 3) * 1.5,
        duration: 7 + (i % 5) * 2.2,
        delay: -(i * 0.65),
        opacity: 0.26 + (i % 4) * 0.1,
      })),
    []
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snow-flake absolute top-0 rounded-full bg-[#F4F8FB]"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.opacity,
            filter: f.size > 3 ? 'blur(0.6px)' : undefined,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

export function WeatherBackground({ condition, reducedMotion = false }: WeatherBackgroundProps) {
  const imageSrc = BG_ASSETS[condition] ?? BG_ASSETS['partly-cloudy'];
  const overlay = TINT_OVERLAYS[condition] ?? TINT_OVERLAYS['partly-cloudy'];
  const isBrightSky =
    condition === 'sunny' || condition === 'partly-cloudy' || condition === 'cloudy';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0E1E2E]"
      aria-hidden="true"
    >
      <AnimatePresence mode="sync">
        <motion.div
          key={condition}
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.1 : 1.1, ease: 'easeInOut' }}
          className="absolute inset-0"
        >
          <img
            src={imageSrc}
            alt=""
            className={`h-full w-full object-cover object-center ${reducedMotion ? '' : 'bg-drift'}`}
            loading="eager"
            decoding="async"
          />
          <div className="absolute inset-0" style={{ background: overlay }} />
        </motion.div>
      </AnimatePresence>

      {/* Gentle bottom grounding gradient so lower cards always have crisp separation */}
      <div
        className="absolute inset-0"
        style={{
          background: isBrightSky
            ? 'linear-gradient(180deg, rgba(12,32,56,0.22) 0%, transparent 26%, transparent 64%, rgba(10,24,40,0.42) 100%)'
            : 'linear-gradient(180deg, rgba(10,18,24,0.34) 0%, transparent 24%, transparent 72%, rgba(9,16,22,0.58) 100%)',
        }}
      />

      {!reducedMotion && (condition === 'rainy' || condition === 'thunderstorm') && (
        <RainOverlay />
      )}
      {!reducedMotion && condition === 'snow' && <SnowOverlay />}
      {!reducedMotion && condition === 'thunderstorm' && (
        <div
          className="storm-flash absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 82% 28%, rgba(190,235,248,0.36) 0%, transparent 55%)',
          }}
        />
      )}
    </div>
  );
}
