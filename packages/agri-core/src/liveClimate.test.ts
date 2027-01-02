import { describe, expect, it, vi } from 'vitest';
import {
  fetchNasaPowerAgroSeries,
  fetchOpenMeteoSnapshot,
  getWeatherWithOfflineFallback,
  type LiveWeatherSnapshot,
} from './liveClimate.js';

function makeJsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('liveClimate', () => {
  it('normalizes Open-Meteo current and daily weather payload', async () => {
    const fetchMock = vi.fn(async () =>
      makeJsonResponse({
        latitude: 19.076,
        longitude: 72.8777,
        timezone: 'Asia/Kolkata',
        current: {
          temperature_2m: 28.4,
          relative_humidity_2m: 71,
          precipitation: 0.2,
          wind_speed_10m: 11.5,
          weather_code: 2,
        },
        daily: {
          time: ['2027-01-03', '2027-01-04'],
          temperature_2m_max: [31.0, 30.2],
          temperature_2m_min: [21.5, 22.0],
          precipitation_sum: [0.0, 6.4],
          weather_code: [1, 61],
        },
      })
    );

    const snap = await fetchOpenMeteoSnapshot(19.076, 72.8777, 2, { fetchImpl: fetchMock });
    expect(snap.source).toBe('open-meteo');
    expect(snap.timezone).toBe('Asia/Kolkata');
    expect(snap.current.temperatureC).toBe(28.4);
    expect(snap.daily).toHaveLength(2);
    expect(snap.daily[1].precipitationMm).toBe(6.4);
  });

  it('converts NASA POWER -999 sentinel values to null', async () => {
    const fetchMock = vi.fn(async () =>
      makeJsonResponse({
        properties: {
          parameter: {
            T2M: { '20261201': 26.8, '20261202': -999 },
            PRECTOTCORR: { '20261201': 0.5, '20261202': 0.0 },
            ALLSKY_SFC_SW_DWN: { '20261201': 5.1, '20261202': -999 },
          },
        },
      })
    );

    const rows = await fetchNasaPowerAgroSeries(19.076, 72.8777, '20261201', '20261202', {
      fetchImpl: fetchMock,
    });
    expect(rows).toEqual([
      { date: '20261201', tempAvgC: 26.8, precipitationMm: 0.5, solarRadiationKwhM2: 5.1 },
      { date: '20261202', tempAvgC: null, precipitationMm: 0.0, solarRadiationKwhM2: null },
    ]);
  });

  it('falls back to cached snapshot when offline', async () => {
    const cached: LiveWeatherSnapshot = {
      latitude: 19.076,
      longitude: 72.8777,
      timezone: 'Asia/Kolkata',
      source: 'open-meteo',
      fetchedAt: '2027-01-02T00:00:00.000Z',
      current: {
        temperatureC: 27,
        humidityPct: 68,
        precipitationMm: 0,
        windKmh: 8,
        weatherCode: 0,
      },
      daily: [],
    };
    const fetchMock = vi.fn(async () => {
      throw new Error('Network offline');
    });

    const result = await getWeatherWithOfflineFallback(19.076, 72.8777, cached, {
      fetchImpl: fetchMock,
    });
    expect(result.source).toBe('fallback');
    expect(result.current.temperatureC).toBe(27);
  });
});
