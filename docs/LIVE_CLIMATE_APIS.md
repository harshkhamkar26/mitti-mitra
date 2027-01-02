# Live Agro-Climate APIs (`packages/agri-core/src/liveClimate.ts`)

Adds zero-dependency, offline-safe live agro-climate fetchers verified via [apipulse-workbench](https://github.com/harshkhamkar26/apipulse-workbench).

## Verified No-Auth Sources
- **Open-Meteo Forecast API** (`200 OK`, JSON, CORS-enabled) — current temperature, humidity, rainfall, wind, and daily forecasts.
- **NASA POWER Agroclimatology API** (`200 OK`, JSON, CORS-enabled) — daily `T2M`, `PRECTOTCORR`, and `ALLSKY_SFC_SW_DWN` solar radiation series (converts `-999` sentinels to `null`).

## Quick Usage

```ts
import {
  fetchNasaPowerAgroSeries,
  getWeatherWithOfflineFallback,
} from '@mitti-mitra/agri-core';

const weather = await getWeatherWithOfflineFallback(19.076, 72.8777, cachedSnapshot);
const agro = await fetchNasaPowerAgroSeries(19.076, 72.8777, '20261201', '20261207');
```

## Notes
- When offline, `getWeatherWithOfflineFallback` cleanly returns the cached snapshot marked with `source: 'fallback'`.
- For shared TTL caching during local dev, run `apipulse-workbench` and query `/v1/weather` and `/v1/agri/nasa-power`.
