# Aeris Weather

A flat, high-contrast weather web application built with React, TypeScript, Tailwind CSS, Recharts, and Leaflet. Focused on legibility, one source of truth for numbers, practical daily guidance, and real global weather data with zero API keys required.

## What's Included

- **Overview**
  - Current temperature hero with feels-like, today's exact high/low (identical rounding and data source as the 7-day forecast), and one plain-language summary generated directly from live readings.
  - Practical **What to wear** guidance derived from apparent temperature, wind, UV, and precipitation probability.
  - Active official weather alert banner when NOAA / National Weather Service reports an alert for US locations.
  - Keyboard-accessible horizontal 24-hour forecast scroller with precipitation chances highlighted above 30%.
  - **7-day range bars** plotted against the week's overall min–max scale with precipitation probability alongside and expandable daily details.
  - Utility strip for Wind speed & compass direction, UV index, Sunrise & sunset, Humidity, Visibility, and Pressure.
- **Forecast**
  - **Charts & history**: Recharts 48-hour temperature and precipitation charts clearly separated from Open-Meteo Historical Archive observations (`30d`, `90d`, `1y`, or custom range).
  - **Radar & world map**: Keyless Esri World Dark/Light Gray Canvas map (auto-matches appearance mode) with live RainViewer precipitation radar playback, 65 global city markers, click-anywhere-on-Earth weather lookup, and a filterable/sortable world cities list.
- **Air Quality**
  - Live US/EU AQI, 24-hour AQI & PM2.5 trend chart with labeled axes and legend, pollutant readouts (PM2.5, PM10, O₃, NO₂, SO₂, CO), practical guidance, and official NOAA/NWS weather alerts (explicitly indicating unavailability outside US coverage).
- **Accessibility & Controls**
  - Light and dark mode with WCAG AA+ contrast.
  - `°C` / `°F`, `km/h` / `mph`, and `12h` / `24h` preferences persisted in `localStorage`.
  - `⌘K` / `Ctrl+K` city search with Open-Meteo autocomplete and on-demand browser geolocation.

## Live Data Sources

No API keys or backend required:

- [Open-Meteo Forecast API](https://open-meteo.com/en/docs)
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api)
- [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api)
- [RainViewer Weather Maps API](https://www.rainviewer.com/api.html)
- [NOAA / National Weather Service API](https://www.weather.gov/documentation/services-web-api) (US alerts)
- [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/) (reverse geocoding on demand)

## Development

```bash
npm install
npm run dev
```

## Build & Verify

```bash
npm run lint   # tsc --noEmit
npm run build  # tsc -b && vite build
```
