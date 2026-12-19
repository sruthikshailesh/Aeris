# AERIS — Weather, beautifully understood.

AERIS is a cinematic, glassmorphic weather intelligence web application built with React, TypeScript, Tailwind CSS, Framer Motion, Recharts, Leaflet, and Three.js.

It blends editorial dark-mode typography and dynamic weather-responsive atmospheric backgrounds with live meteorological data, interactive radar imagery, historical climate archives, air quality monitoring, and transparent rule-based planning insights.

## Features

- **Overview Dashboard**: Oversized current temperature hero with animated count-up, contextual weather descriptions, recently viewed location cards with live summaries, scrollable 24-hour timeline, smooth interactive 7-day SVG temperature/precipitation curve with expandable daily detail panels, and full atmospheric telemetry (humidity, wind speed & compass bearing, UV index, visibility, sea-level/surface pressure, and live sunrise/sunset arc).
- **Weather Explorer**: Interactive Leaflet dark map powered by real RainViewer precipitation radar and infrared satellite cloud layers with play/pause animation and timeline scrubber, clickable city markers, jump-to-city search, and legend. Clearly indicates when wind vector tile layers are unavailable on open free providers.
- **Weather Analytics**: Recharts visualizations clearly separating **Forecast Data** (48-hour temperature trend & precipitation probability/volume) from **Historical Observations** (Open-Meteo Archive API daily high/low range, period summary stats, monthly averages, preset ranges, and custom date pickers).
- **Air Quality & Alerts**: Real-time US/EU AQI gauge, PM2.5, PM10, O₃, NO₂, SO₂, CO, UV, humidity, wind, visibility, 24-hour AQI chart, and contextual guidance. Real official weather alerts are integrated for US locations via NOAA / National Weather Service (`api.weather.gov`); non-US regions honestly display unavailability rather than fabricating alerts.
- **Weather Insights**: Deterministic, transparent rule-based recommendations for General Outlook, Outdoor Window (0–100 comfort score), Umbrella Check, Suggested Attire, Outdoor Exercise suitability, and 7-day Rain Preparedness—each displaying its exact rule basis.
- **Dynamic Atmospheric Backgrounds**: Six locally bundled cinematic cloudscapes (`sunny`, `cloudy`, `rainy`, `thunderstorm`, `snow`, `night`) paired with subtle drift, ambient lighting shifts, rain/snow particles, and full `prefers-reduced-motion` support.
- **Interactive 3D Globe**: Compact Three.js globe embedded in the floating sidebar with Fresnel atmospheric glow, drag rotation, glowing clickable city markers, and an automatic SVG fallback when WebGL is unavailable.
- **Search, Geolocation & Preferences**: Global city autocomplete (`⌘K` / `Ctrl+K`), on-demand browser geolocation with graceful denied-permission handling, saved city pinning/reordering, `°C`/`°F`, `km/h`/`mph`, `12h`/`24h`, and reduced-motion toggle—all persisted locally in `localStorage`.

## Tech Stack

- **UI & Build**: React 18, TypeScript, Vite, Tailwind CSS
- **Motion**: Framer Motion
- **Charts**: Recharts + custom smooth SVG cubic Bézier curve
- **Maps**: Leaflet + Esri World Dark Gray Canvas basemap
- **3D Globe**: Three.js (with static SVG fallback)
- **Icons**: Lucide React

## Live API Sources

All live weather and environmental data comes directly from free, verified public APIs (no backend required):

| Capability | Provider |
| --- | --- |
| Current, Hourly & 7-Day Forecast | [Open-Meteo Forecast API](https://open-meteo.com/en/docs) |
| Global City Search / Autocomplete | [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) |
| Reverse Geocoding (Geolocation) | [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/) |
| Air Quality & Trace Gases | [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) |
| Historical Weather Archive | [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api) |
| Live Precipitation Radar & IR Clouds | [RainViewer Weather Maps API](https://www.rainviewer.com/api.html) |
| Official Active Weather Alerts (US) | [NOAA / National Weather Service API](https://www.weather.gov/documentation/services-web-api) |

Requests include in-memory TTL caching, `AbortController` cancellation on rapid city changes, explicit loading skeletons, and honest retryable error states. Hardcoded sample data is never silently substituted for failed API requests.

## Project Architecture

```text
public/backgrounds/        # Locally bundled cinematic atmospheric cloudscapes
src/
  components/
    airquality/            # AQI gauge, particulates, 24h chart & real NWS alerts
    analytics/             # Forecast & Open-Meteo historical archive Recharts views
    background/            # Weather-responsive background + particle overlays
    explorer/              # Leaflet radar & IR cloud explorer map
    globe/                 # Three.js interactive globe + SVG fallback
    insights/              # Transparent rule-based insights cards
    layout/                # Floating sidebar, header, mobile bottom nav & drawer
    overview/              # Hero, recent cards, hourly strip, 7-day curve, metrics
    search/                # Command search overlay & preferences modal
    ui/                    # GlassCard, WeatherIcon, CountUpTemp, Skeleton, ErrorState
  hooks/                   # Global WeatherStore context & timezone-aware clock
  services/                # Typed API modules with caching & cancellation
  types/                   # Strict TypeScript domain interfaces
  utils/                   # Units, WMO codes, local time helpers, storage, AQI, rules
```

## Local Development

```bash
npm install
npm run dev
```

## Verification & Production Build

```bash
npm run lint     # TypeScript strict type-check (tsc --noEmit)
npm run build    # Type-check and build optimized production bundle to dist/
npm run preview  # Preview the production build locally
```

## Deployment

AERIS is a static single-page Vite application and can be deployed directly to **Vercel**, **Netlify**, **Cloudflare Pages**, or **GitHub Pages**:

1. Connect the repository to your hosting provider.
2. Set the build command to `npm run build`.
3. Set the output directory to `dist`.
4. No environment variables or API keys are required.
