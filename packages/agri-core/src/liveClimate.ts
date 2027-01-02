/**
 * Live agro-climate client for Mitti Mitra (zero new dependencies).
 *
 * Uses live-verified no-auth endpoints documented in ApiPulse Workbench:
 * - Open-Meteo Forecast API (short-term field weather & rainfall)
 * - NASA POWER Agroclimatology API (solar radiation, temp & precipitation history)
 *
 * Includes offline-safe fallback support so the PWA keeps working cleanly
 * when rural connectivity drops.
 */

export interface LiveWeatherPoint {
  date: string;
  tempMaxC: number;
  tempMinC: number;
  precipitationMm: number;
  weatherCode: number;
}

export interface LiveWeatherSnapshot {
  latitude: number;
  longitude: number;
  timezone: string;
  source: 'open-meteo' | 'fallback';
  fetchedAt: string;
  current: {
    temperatureC: number;
    humidityPct: number;
    precipitationMm: number;
    windKmh: number;
    weatherCode: number;
  };
  daily: LiveWeatherPoint[];
}

export interface NasaPowerDailyPoint {
  date: string;
  tempAvgC: number | null;
  precipitationMm: number | null;
  solarRadiationKwhM2: number | null;
}

export interface FetchOptions {
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = 10000,
  fetchImpl: typeof fetch = fetch
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchOpenMeteoSnapshot(
  latitude: number,
  longitude: number,
  forecastDays = 5,
  options: FetchOptions = {}
): Promise<LiveWeatherSnapshot> {
  const days = Math.max(1, Math.min(10, Math.round(forecastDays)));
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,precipitation,relative_humidity_2m,wind_speed_10m,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum` +
    `&timezone=auto&forecast_days=${days}`;

  const raw = await fetchJsonWithTimeout<{
    latitude: number;
    longitude: number;
    timezone?: string;
    current: {
      temperature_2m: number;
      relative_humidity_2m: number;
      precipitation: number;
      wind_speed_10m: number;
      weather_code: number;
    };
    daily?: {
      time?: string[];
      weather_code?: number[];
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
      precipitation_sum?: number[];
    };
  }>(url, options.timeoutMs ?? 10000, options.fetchImpl ?? fetch);

  const times = raw.daily?.time ?? [];
  const daily: LiveWeatherPoint[] = times.map((date, idx) => ({
    date,
    tempMaxC: Number(raw.daily?.temperature_2m_max?.[idx] ?? 0),
    tempMinC: Number(raw.daily?.temperature_2m_min?.[idx] ?? 0),
    precipitationMm: Number(raw.daily?.precipitation_sum?.[idx] ?? 0),
    weatherCode: Number(raw.daily?.weather_code?.[idx] ?? 0),
  }));

  return {
    latitude: raw.latitude,
    longitude: raw.longitude,
    timezone: raw.timezone ?? 'UTC',
    source: 'open-meteo',
    fetchedAt: new Date().toISOString(),
    current: {
      temperatureC: raw.current.temperature_2m,
      humidityPct: raw.current.relative_humidity_2m,
      precipitationMm: raw.current.precipitation,
      windKmh: raw.current.wind_speed_10m,
      weatherCode: raw.current.weather_code,
    },
    daily,
  };
}

/**
 * Normalize NASA POWER agroclimatology daily point response.
 * Missing-data sentinel values (-999) are converted to null cleanly.
 */
export async function fetchNasaPowerAgroSeries(
  latitude: number,
  longitude: number,
  startYYYYMMDD: string,
  endYYYYMMDD: string,
  options: FetchOptions = {}
): Promise<NasaPowerDailyPoint[]> {
  const url =
    `https://power.larc.nasa.gov/api/temporal/daily/point` +
    `?parameters=T2M,PRECTOTCORR,ALLSKY_SFC_SW_DWN&community=AG` +
    `&longitude=${longitude}&latitude=${latitude}` +
    `&start=${startYYYYMMDD}&end=${endYYYYMMDD}&format=JSON`;

  const raw = await fetchJsonWithTimeout<{
    properties?: {
      parameter?: {
        T2M?: Record<string, number>;
        PRECTOTCORR?: Record<string, number>;
        ALLSKY_SFC_SW_DWN?: Record<string, number>;
      };
    };
  }>(url, options.timeoutMs ?? 15000, options.fetchImpl ?? fetch);

  const p = raw.properties?.parameter;
  const temp = p?.T2M ?? {};
  const rain = p?.PRECTOTCORR ?? {};
  const solar = p?.ALLSKY_SFC_SW_DWN ?? {};
  const clean = (v: number | undefined): number | null =>
    v === undefined || v <= -900 ? null : Number(v);

  return Object.keys(temp)
    .sort()
    .map((date) => ({
      date,
      tempAvgC: clean(temp[date]),
      precipitationMm: clean(rain[date]),
      solarRadiationKwhM2: clean(solar[date]),
    }));
}

/** Offline-first wrapper: returns fresh snapshot or falls back to cached snapshot. */
export async function getWeatherWithOfflineFallback(
  latitude: number,
  longitude: number,
  cachedSnapshot: LiveWeatherSnapshot | null,
  options: FetchOptions = {}
): Promise<LiveWeatherSnapshot> {
  try {
    return await fetchOpenMeteoSnapshot(latitude, longitude, 5, options);
  } catch (err) {
    if (cachedSnapshot) {
      return { ...cachedSnapshot, source: 'fallback' };
    }
    throw err;
  }
}
