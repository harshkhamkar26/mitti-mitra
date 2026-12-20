import type { DailyWeatherPoint } from '@mitti-mitra/agri-core';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      credentials: 'include',
      ...init,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: json?.error ?? json?.message ?? `Request failed (${res.status})`,
      };
    }
    return { ok: true, data: json as T };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'API server unreachable or device is offline.',
    };
  }
}

/**
 * Fetches real live weather from Open-Meteo directly if the backend API is not running
 * (Open-Meteo requires NO API key and is CORS-enabled).
 */
export async function fetchOpenMeteoLive(lat: number, lon: number): Promise<{
  ok: true;
  source: string;
  fetchedAt: string;
  current?: { tempC: number; humidityPct: number; windKmh: number; precipMm: number };
  daily: DailyWeatherPoint[];
} | { ok: false; error: string }> {
  // Try API adapter first if online
  const apiRes = await apiFetch<{
    weather: {
      source: string;
      fetchedAt: string;
      current?: { tempC: number; humidityPct: number; windKmh: number; precipMm: number };
      daily: DailyWeatherPoint[];
    };
  }>(`/api/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
  if (apiRes.ok && apiRes.data.weather?.daily?.length) {
    return {
      ok: true,
      source: apiRes.data.weather.source,
      fetchedAt: apiRes.data.weather.fetchedAt,
      current: apiRes.data.weather.current,
      daily: apiRes.data.weather.daily,
    };
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,wind_speed_10m_max&timezone=auto&forecast_days=7`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const daily: DailyWeatherPoint[] = (data.daily?.time ?? []).map((date: string, i: number) => ({
      date,
      tempMaxC: data.daily.temperature_2m_max[i] ?? 0,
      tempMinC: data.daily.temperature_2m_min[i] ?? 0,
      precipMm: data.daily.precipitation_sum[i] ?? 0,
      precipProbPct: data.daily.precipitation_probability_max[i] ?? 0,
      et0Mm: data.daily.et0_fao_evapotranspiration[i] ?? 0,
      windMaxKmh: data.daily.wind_speed_10m_max[i] ?? 0,
    }));
    return {
      ok: true,
      source: 'Open-Meteo (open-meteo.com)',
      fetchedAt: new Date().toISOString(),
      current: data.current
        ? {
            tempC: data.current.temperature_2m,
            humidityPct: data.current.relative_humidity_2m,
            windKmh: data.current.wind_speed_10m,
            precipMm: data.current.precipitation,
          }
        : undefined,
      daily,
    };
  } catch {
    return { ok: false, error: 'Could not reach live weather service.' };
  }
}

export function formatRelativeAge(isoDate: string): string {
  const ms = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(0, Math.round(ms / 60000));
  if (mins < 2) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 48) return `${hrs} hr ago`;
  return `${Math.round(hrs / 24)} days ago`;
}
