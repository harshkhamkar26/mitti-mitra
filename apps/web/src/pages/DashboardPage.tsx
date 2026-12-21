import { Bug, CalendarCheck, ClipboardCheck, CloudSun, Layers, MessageCircle, Settings2, Sprout, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { rateSoilSample } from '@mitti-mitra/agri-core';
import mspData from '../../../../reference-data/msp.json';
import { db, type FarmRecord, type FieldRecord, type SoilReportRecord, type TaskRecord, type WeatherCacheRecord } from '../lib/db';
import { fetchOpenMeteoLive, formatRelativeAge } from '../lib/api';
import { BaburaoAvatar } from '../components/BaburaoAvatar';
import { SpeakerButton } from '../components/SpeakerButton';

export function DashboardPage() {
  const { t } = useTranslation();
  const [farm, setFarm] = useState<FarmRecord | null>(null);
  const [field, setField] = useState<FieldRecord | null>(null);
  const [soil, setSoil] = useState<SoilReportRecord | null>(null);
  const [weather, setWeather] = useState<WeatherCacheRecord | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);

  const loadTasks = async () => {
    const all = await db.tasks.toArray();
    const pending = all
      .filter((x) => !x.done)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 4);
    setTasks(pending);
  };

  useEffect(() => {
    (async () => {
      const f = await db.farms.toCollection().first();
      const fl = await db.fields.toCollection().first();
      const sr = await db.soilReports.orderBy('createdAt').last().catch(() => undefined);
      setFarm(f ?? null);
      setField(fl ?? null);
      setSoil(sr ?? null);
      await loadTasks();

      const lat = f?.latitude ?? 18.52;
      const lon = f?.longitude ?? 73.86;
      const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
      const cached = await db.weatherCache.get(key);
      if (cached) {
        setWeather(cached);
      }

      // Auto-fetch live Open-Meteo forecast if online and cache is missing or >30m old
      const isStale = !cached || Date.now() - new Date(cached.fetchedAt).getTime() > 30 * 60 * 1000;
      if (navigator.onLine && isStale) {
        setWeatherLoading(true);
        const live = await fetchOpenMeteoLive(lat, lon);
        setWeatherLoading(false);
        if (live.ok) {
          const rec: WeatherCacheRecord = {
            id: key,
            fetchedAt: live.fetchedAt,
            source: live.source,
            current: live.current,
            daily: live.daily,
          };
          await db.weatherCache.put(rec);
          setWeather(rec);
        }
      }
    })();
  }, []);

  const toggleTaskDone = async (tk: TaskRecord) => {
    await db.tasks.update(tk.id, { done: true });
    await loadTasks();
  };

  const soilRating = soil ? rateSoilSample(soil.sample) : null;
  const locationText = farm?.district
    ? `${farm.village ? `${farm.village}, ` : ''}${farm.district}, ${farm.state}`
    : t('tagline');
  const greetingText = farm
    ? `${t('home.greeting')}! ${farm.name} (${locationText}). ${
        weather?.current
          ? `Temperature ${weather.current.tempC}°C, rain chance ${weather.daily[0]?.precipProbPct ?? 0}%.`
          : 'Open Weather to fetch the latest forecast.'
      }`
    : `${t('home.greeting')}! Welcome to Mitti Mitra.`;

  return (
    <div className="space-y-5">
      {/* Greeting Banner */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-mm-border bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <BaburaoAvatar size={72} />
          <div>
            <h1 className="text-xl font-bold text-mm-primary">
              {t('home.greeting')}{farm ? `, ${farm.name}` : ''}
            </h1>
            <p className="text-sm text-mm-muted">
              {locationText}
              {field ? ` · ${field.areaAcres} acre` : ''}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <SpeakerButton text={greetingText} />
              <Link
                to="/settings"
                className="tap-target inline-flex items-center gap-1 rounded-full border border-mm-border bg-mm-bg px-3 py-1.5 text-xs font-semibold text-mm-soil hover:bg-stone-100"
              >
                <Settings2 className="h-3.5 w-3.5" aria-hidden />
                Edit Farm
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <section aria-label={t('home.quickActions')} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link to="/digital-twin" className="tap-target flex flex-col items-center gap-1.5 rounded-xl bg-mm-leaf-soft border border-mm-leaf/40 p-3 text-center font-semibold text-mm-primary hover:bg-green-100">
          <Layers className="h-6 w-6" aria-hidden />
          <span className="text-sm">Digital Twin</span>
        </Link>
        <Link to="/planner" className="tap-target flex flex-col items-center gap-1.5 rounded-xl bg-mm-water-soft border border-mm-water/40 p-3 text-center font-semibold text-mm-water-dark hover:bg-sky-100">
          <ClipboardCheck className="h-6 w-6" aria-hidden />
          <span className="text-sm">Action Planner</span>
        </Link>
        <Link to="/baburao" className="tap-target flex flex-col items-center gap-1.5 rounded-xl bg-mm-saffron-soft border border-mm-saffron/40 p-3 text-center font-semibold text-mm-saffron-dark hover:bg-orange-100">
          <MessageCircle className="h-6 w-6" aria-hidden />
          <span className="text-sm">{t('home.askBaburao')}</span>
        </Link>
        <Link to="/pest" className="tap-target flex flex-col items-center gap-1.5 rounded-xl bg-white border border-mm-border p-3 text-center font-semibold text-mm-soil hover:bg-stone-50">
          <Bug className="h-6 w-6" aria-hidden />
          <span className="text-sm">{t('home.pestCheck')}</span>
        </Link>
      </section>
      <div className="flex flex-wrap gap-2 text-xs">
        <Link to="/soil" className="tap-target inline-flex items-center gap-1 rounded-full border border-mm-border bg-white px-3 py-1.5 font-semibold text-mm-primary"><Sprout className="h-3.5 w-3.5" aria-hidden /> Soil</Link>
        <Link to="/crops" className="tap-target inline-flex items-center gap-1 rounded-full border border-mm-border bg-white px-3 py-1.5 font-semibold text-mm-primary"><TrendingUp className="h-3.5 w-3.5" aria-hidden /> Best Crops</Link>
        <Link to="/finance" className="tap-target inline-flex items-center gap-1 rounded-full border border-mm-border bg-white px-3 py-1.5 font-semibold text-mm-primary">Finance</Link>
        <Link to="/traceability" className="tap-target inline-flex items-center gap-1 rounded-full border border-mm-border bg-white px-3 py-1.5 font-semibold text-mm-primary">Traceability</Link>
        <Link to="/fpo" className="tap-target inline-flex items-center gap-1 rounded-full border border-mm-border bg-white px-3 py-1.5 font-semibold text-mm-primary">FPO</Link>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Weather card (auto-fetched live from Open-Meteo) */}
        <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold text-mm-water-dark">
              <CloudSun className="h-5 w-5" aria-hidden />
              {t('home.todayWeather')}
            </h2>
            <Link to="/weather" className="text-sm font-semibold text-mm-primary underline">Open</Link>
          </div>
          {weather?.current ? (
            <div className="mt-3">
              <div className="text-3xl font-bold text-mm-ink">{weather.current.tempC}°C</div>
              <p className="text-sm text-mm-muted">
                Rain chance today: {weather.daily[0]?.precipProbPct ?? 0}% · Wind: {weather.current.windKmh} km/h
              </p>
              <p className="mt-1 text-xs text-mm-muted">
                Source: {weather.source} · Updated {formatRelativeAge(weather.fetchedAt)}
              </p>
            </div>
          ) : weatherLoading ? (
            <p className="mt-3 text-sm text-mm-muted">Fetching live Open-Meteo forecast…</p>
          ) : (
            <p className="mt-3 text-sm text-mm-muted">{t('home.noWeather')}</p>
          )}
        </section>

        {/* Soil Health card */}
        <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold text-mm-primary">
              <Sprout className="h-5 w-5" aria-hidden />
              {t('home.soilStatus')}
            </h2>
            <Link to="/soil" className="text-sm font-semibold text-mm-primary underline">Open</Link>
          </div>
          {soilRating ? (
            <div className="mt-3 space-y-1 text-sm">
              <p className="font-semibold">
                {soil?.sourceKind === 'estimate' ? 'Estimate, not a measurement' : 'Confirmed soil report'}
              </p>
              <p className="text-mm-muted">
                Low: {soilRating.summaryCounts.low} · Medium/OK: {soilRating.summaryCounts.medium} · High: {soilRating.summaryCounts.high} · N/A: {soilRating.summaryCounts.unavailable}
              </p>
              <p className="text-xs text-mm-muted">Review status: {soilRating.reviewStatus}</p>
            </div>
          ) : (
            <div className="mt-3 space-y-2 text-sm text-mm-muted">
              <p>{t('home.noSoil')}</p>
              <Link to="/soil" className="inline-block font-semibold text-mm-primary underline">
                Start soil check →
              </Link>
            </div>
          )}
        </section>

        {/* Today's Tasks */}
        <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold text-mm-ink">
              <CalendarCheck className="h-5 w-5 text-mm-primary" aria-hidden />
              {t('home.todayTasks')}
            </h2>
            <Link to="/fertilizer" className="text-sm font-semibold text-mm-primary underline">Manage</Link>
          </div>
          {tasks.length > 0 ? (
            <ul className="mt-3 space-y-2 text-sm">
              {tasks.map((tk) => (
                <li key={tk.id} className="flex items-start gap-2 rounded-lg bg-mm-bg px-3 py-2">
                  <input
                    type="checkbox"
                    aria-label={`Mark ${tk.title} done`}
                    onChange={() => toggleTaskDone(tk)}
                    className="mt-1 h-4 w-4 accent-mm-primary shrink-0"
                  />
                  <span className="flex-1">{tk.title}</span>
                  <span className="shrink-0 text-xs font-semibold text-mm-soil">{tk.dueDate}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3 space-y-2 text-sm text-mm-muted">
              <p>{t('home.noTasks')}</p>
              <Link to="/fertilizer" className="inline-block font-semibold text-mm-primary underline">
                Open Fertilizer &amp; Calendar →
              </Link>
            </div>
          )}
        </section>

        {/* Official MSP snapshot */}
        <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-mm-ink">{t('home.mspSnapshot')}</h2>
            <Link to="/market" className="text-sm font-semibold text-mm-primary underline">All</Link>
          </div>
          <ul className="mt-3 space-y-1.5 text-sm">
            {mspData.entries.slice(0, 4).map((m) => (
              <li key={m.cropId} className="flex justify-between">
                <span>{m.name} <span className="text-xs text-mm-muted">({m.season})</span></span>
                <span className="font-bold">₹{m.mspPerQuintalInr}/qtl</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-mm-muted">Source: {mspData.sourceName} (live mandi API shown on Market page).</p>
        </section>
      </div>

      <p className="rounded-xl border border-mm-border bg-mm-saffron-soft/60 px-4 py-3 text-sm text-mm-ink">
        {t('kvkHelp')}
      </p>
    </div>
  );
}
