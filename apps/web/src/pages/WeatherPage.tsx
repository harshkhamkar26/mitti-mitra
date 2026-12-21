import { AlertTriangle, CloudRain, Droplets, RefreshCw, Wind } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ALL_CROPS,
  computeIrrigationAdvice,
  computeWeatherAlerts,
  type SoilTypeKey,
} from '@mitti-mitra/agri-core';
import { db, type FarmRecord, type FieldRecord, type WeatherCacheRecord } from '../lib/db';
import { fetchOpenMeteoLive, formatRelativeAge } from '../lib/api';
import { DISTRICT_PRESETS } from '../lib/locations';
import { SpeakerButton } from '../components/SpeakerButton';

export function WeatherPage() {
  const [farm, setFarm] = useState<FarmRecord | null>(null);
  const [field, setField] = useState<FieldRecord | null>(null);
  const [weather, setWeather] = useState<WeatherCacheRecord | null>(null);
  const [cropId, setCropId] = useState('wheat');
  const [dayAfterSowing, setDayAfterSowing] = useState(35);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLocKey, setSelectedLocKey] = useState<string>('saved');

  const fetchForCoords = async (lat: number, lon: number) => {
    setLoading(true);
    setError(null);
    const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
    const live = await fetchOpenMeteoLive(lat, lon);
    setLoading(false);
    if (!live.ok) {
      setError(`${live.error} Showing last saved data (if available).`);
      return;
    }
    const rec: WeatherCacheRecord = {
      id: key,
      fetchedAt: live.fetchedAt,
      source: live.source,
      current: live.current,
      daily: live.daily,
    };
    await db.weatherCache.put(rec);
    setWeather(rec);
  };

  const loadLocal = async () => {
    const f = await db.farms.toCollection().first();
    const fl = await db.fields.toCollection().first();
    setFarm(f ?? null);
    setField(fl ?? null);
    if (fl?.currentCropId) setCropId(fl.currentCropId);
    const lat = f?.latitude ?? 18.52;
    const lon = f?.longitude ?? 73.86;
    const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
    const cached = await db.weatherCache.get(key);
    if (cached) setWeather(cached);
    return { lat, lon, key };
  };

  const refresh = async () => {
    setLoading(true);
    setError(null);
    const { lat, lon, key } = await loadLocal();
    const live = await fetchOpenMeteoLive(lat, lon);
    setLoading(false);
    if (!live.ok) {
      setError(`${live.error} Showing last saved data (if available).`);
      return;
    }
    const rec: WeatherCacheRecord = {
      id: key,
      fetchedAt: live.fetchedAt,
      source: live.source,
      current: live.current,
      daily: live.daily,
    };
    await db.weatherCache.put(rec);
    setWeather(rec);
  };

  useEffect(() => {
    loadLocal().then((info) => {
      if (navigator.onLine) {
        fetchOpenMeteoLive(info.lat, info.lon).then(async (live) => {
          if (live.ok) {
            const rec: WeatherCacheRecord = {
              id: info.key,
              fetchedAt: live.fetchedAt,
              source: live.source,
              current: live.current,
              daily: live.daily,
            };
            await db.weatherCache.put(rec);
            setWeather(rec);
          }
        });
      }
    });
  }, []);

  const crop = ALL_CROPS.find((c) => c.id === cropId) ?? ALL_CROPS[0];
  const soilType: SoilTypeKey = field?.soilType ?? 'clay_loam';
  const alerts = weather ? computeWeatherAlerts(weather.daily) : [];
  const advice = weather
    ? computeIrrigationAdvice({
        crop,
        soilType,
        dayAfterSowing,
        forecast: weather.daily,
      })
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-mm-water-dark">Weather &amp; Irrigation</h1>
          <p className="text-sm text-mm-muted">
            {selectedLocKey === 'saved'
              ? farm
                ? `${farm.district}, ${farm.state}`
                : 'Pune, Maharashtra (default)'
              : selectedLocKey}
            {weather ? ` · Updated ${formatRelativeAge(weather.fetchedAt)}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Choose district for live weather"
            value={selectedLocKey}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedLocKey(val);
              if (val === 'saved') {
                fetchForCoords(farm?.latitude ?? 18.52, farm?.longitude ?? 73.86);
              } else {
                const preset = DISTRICT_PRESETS.find((d) => `${d.district}, ${d.state}` === val);
                if (preset) fetchForCoords(preset.lat, preset.lon);
              }
            }}
            className="tap-target rounded-xl border border-mm-border bg-white px-3 py-2 text-sm"
          >
            <option value="saved">My Farm ({farm?.district ?? 'Pune'})</option>
            {DISTRICT_PRESETS.map((d) => (
              <option key={`${d.state}-${d.district}`} value={`${d.district}, ${d.state}`}>
                {d.district}, {d.state}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="tap-target inline-flex items-center gap-2 rounded-xl bg-mm-primary px-4 py-2 text-sm font-semibold text-white"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />
            {loading ? 'Updating…' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950">
          {error}
        </div>
      )}

      {!weather && !loading && (
        <div className="rounded-2xl border border-mm-border bg-white p-5 text-sm text-mm-muted">
          No forecast cached yet. Connect to the internet and tap Refresh to fetch live Open-Meteo data.
        </div>
      )}

      {weather?.current && (
        <section className="grid grid-cols-2 gap-3 rounded-2xl border border-mm-border bg-white p-4 shadow-sm sm:grid-cols-4">
          <div>
            <div className="text-xs text-mm-muted">Temperature</div>
            <div className="text-2xl font-bold">{weather.current.tempC}°C</div>
          </div>
          <div>
            <div className="text-xs text-mm-muted">Humidity</div>
            <div className="text-2xl font-bold">{weather.current.humidityPct}%</div>
          </div>
          <div>
            <div className="text-xs text-mm-muted">Wind</div>
            <div className="flex items-center gap-1 text-2xl font-bold">
              <Wind className="h-5 w-5 text-mm-water-dark" aria-hidden />
              {weather.current.windKmh} km/h
            </div>
          </div>
          <div>
            <div className="text-xs text-mm-muted">Rain now</div>
            <div className="flex items-center gap-1 text-2xl font-bold">
              <CloudRain className="h-5 w-5 text-mm-water-dark" aria-hidden />
              {weather.current.precipMm} mm
            </div>
          </div>
        </section>
      )}

      {/* IMD Alerts */}
      {alerts.length > 0 && (
        <section className="space-y-2">
          {alerts.map((al, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-xl border border-amber-500 bg-amber-50 p-3 text-sm text-amber-950"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden />
              <div>
                <strong>{al.date}:</strong> {al.message}
                <span className="block text-xs text-amber-800">Threshold source: {al.source}</span>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* FAO-56 Irrigation Advisor */}
      {advice && (
        <section className="space-y-3 rounded-2xl border border-mm-water/60 bg-mm-water-soft p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold text-mm-water-dark">
              <Droplets className="h-5 w-5" aria-hidden />
              FAO-56 Irrigation Advisor
            </h2>
            <SpeakerButton text={advice.explanation} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Crop
              <select value={cropId} onChange={(e) => setCropId(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
                {ALL_CROPS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Days after sowing
              <input type="number" min={0} max={365} value={dayAfterSowing} onChange={(e) => setDayAfterSowing(Number(e.target.value) || 0)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2" />
            </label>
          </div>

          <p className="rounded-xl bg-white p-3 text-base font-semibold text-mm-ink">{advice.explanation}</p>
          <p className="text-xs text-mm-muted">
            {advice.formulaSource} · Soil: {soilType.replace('_', ' ')} (TAW={advice.tawMm} mm, RAW={advice.rawMm} mm) · ETc today: {advice.etcMmToday} mm · Kc: {advice.kc} ({advice.stage.replace('_', ' ')})
          </p>
        </section>
      )}

      {/* 7-day forecast */}
      {weather && (
        <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-bold text-mm-ink">7-Day Forecast</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-mm-border text-xs text-mm-muted">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Max/Min °C</th>
                  <th className="py-2 pr-3">Rain</th>
                  <th className="py-2 pr-3">ET0</th>
                  <th className="py-2">Wind</th>
                </tr>
              </thead>
              <tbody>
                {weather.daily.map((d) => (
                  <tr key={d.date} className="border-b border-stone-100">
                    <td className="py-2 pr-3 font-medium">{d.date}</td>
                    <td className="py-2 pr-3">{d.tempMaxC}° / {d.tempMinC}°</td>
                    <td className="py-2 pr-3">{d.precipMm} mm ({d.precipProbPct}%)</td>
                    <td className="py-2 pr-3">{d.et0Mm} mm</td>
                    <td className="py-2">{d.windMaxKmh} km/h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-mm-muted">Source: {weather.source}</p>
        </section>
      )}
    </div>
  );
}
