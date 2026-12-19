import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { WeatherConditionKey } from '../../types/weather';

interface WeatherBackgroundProps {
  condition: WeatherConditionKey;
  reducedMotion?: boolean;
}

const BG_ASSETS: Record<WeatherConditionKey, string> = {
  sunny: '/backgrounds/sunny.jpg',
  cloudy: '/backgrounds/cloudy.jpg',
  rainy: '/backgrounds/rainy.jpg',
  thunderstorm: '/backgrounds/thunderstorm.jpg',
  snow: '/backgrounds/snow.jpg',
  night: '/backgrounds/night.jpg',
};

const TINT_OVERLAYS: Record<WeatherConditionKey, string> = {
  sunny:
    'radial-gradient(ellipse 80% 70% at 88% 28%, rgba(242,184,121,0.16) 0%, transparent 65%), linear-gradient(125deg, rgba(11,20,25,0.72) 0%, rgba(11,20,25,0.38) 52%, rgba(20,30,35,0.28) 100%)',
  cloudy:
    'radial-gradient(ellipse 75% 60% at 82% 24%, rgba(130,201,232,0.09) 0%, transparent 60%), linear-gradient(125deg, rgba(11,20,25,0.76) 0%, rgba(20,30,35,0.44) 55%, rgba(11,20,25,0.5) 100%)',
  rainy:
    'radial-gradient(ellipse 75% 65% at 76% 30%, rgba(120,220,235,0.09) 0%, transparent 65%), linear-gradient(125deg, rgba(11,20,25,0.78) 0%, rgba(18,28,35,0.52) 55%, rgba(11,20,25,0.56) 100%)',
  thunderstorm:
    'radial-gradient(ellipse 65% 60% at 85% 32%, rgba(120,220,235,0.11) 0%, transparent 60%), linear-gradient(125deg, rgba(8,14,19,0.82) 0%, rgba(14,22,28,0.54) 55%, rgba(9,16,22,0.62) 100%)',
  snow:
    'radial-gradient(ellipse 75% 65% at 82% 24%, rgba(220,235,244,0.1) 0%, transparent 60%), linear-gradient(125deg, rgba(11,20,25,0.74) 0%, rgba(22,34,42,0.46) 55%, rgba(11,20,25,0.52) 100%)',
  night:
    'radial-gradient(ellipse 70% 60% at 78% 22%, rgba(130,201,232,0.08) 0%, transparent 65%), linear-gradient(135deg, rgba(7,13,18,0.82) 0%, rgba(11,20,25,0.48) 55%, rgba(11,20,25,0.58) 100%)',
};

function RainOverlay() {
  const drops = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        id: i,
        left: `${(i * 3.1 + (i % 5) * 1.4) % 100}%`,
        height: 44 + (i % 4) * 18,
        duration: 1.15 + (i % 7) * 0.14,
        delay: -(i * 0.27),
        opacity: 0.1 + (i % 4) * 0.06,
      })),
    []
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {drops.map((d) => (
        <span
          key={d.id}
          className="rain-streak absolute top-0 w-px rounded-full bg-gradient-to-b from-transparent via-[#82C9E8] to-transparent"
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
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${(i * 3.7 + (i % 6) * 2.1) % 100}%`,
        size: 2 + (i % 3) * 1.5,
        duration: 7 + (i % 5) * 2.2,
        delay: -(i * 0.65),
        opacity: 0.22 + (i % 4) * 0.1,
      })),
    []
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snow-flake absolute top-0 rounded-full bg-[#EBF3F7]"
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
  const imageSrc = BG_ASSETS[condition] ?? BG_ASSETS.cloudy;
  const overlay = TINT_OVERLAYS[condition] ?? TINT_OVERLAYS.cloudy;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0B1419]"
      aria-hidden="true"
    >
      <AnimatePresence mode="sync">
        <motion.div
          key={condition}
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.1 : 1.25, ease: 'easeInOut' }}
          className="absolute inset-0"
        >
          <img
            src={imageSrc}
            alt=""
            className={`h-full w-full object-cover object-center ${reducedMotion ? '' : 'bg-drift'}`}
            loading="eager"
            decoding="async"
          />
          <div
            className={`absolute inset-0 ${reducedMotion ? '' : 'ambient-pulse'}`}
            style={{ background: overlay }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Subtle legibility vignette along bottom and left edges */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(11,20,25,0.42) 0%, transparent 24%, transparent 72%, rgba(11,20,25,0.72) 100%)',
        }}
      />

      {/* Restrained atmospheric particle effects */}
      {!reducedMotion && (condition === 'rainy' || condition === 'thunderstorm') && (
        <RainOverlay />
      )}
      {!reducedMotion && condition === 'snow' && <SnowOverlay />}
      {!reducedMotion && condition === 'thunderstorm' && (
        <div
          className="storm-flash absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 82% 28%, rgba(190,235,248,0.42) 0%, transparent 55%)',
          }}
        />
      )}
    </div>
  );
}
