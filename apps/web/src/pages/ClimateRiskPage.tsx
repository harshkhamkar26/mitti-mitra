import { AlertTriangle, CloudLightning, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { assessClimateRisks } from '@mitti-mitra/agri-core';
import { db, type WeatherCacheRecord } from '../lib/db';
import { formatRelativeAge } from '../lib/api';

export function ClimateRiskPage() {
  const [weather, setWeather] = useState<WeatherCacheRecord | null>(null);

  useEffect(() => {
    db.weatherCache.toCollection().first().then((w) => setWeather(w ?? null));
  }, []);

  const assessment = assessClimateRisks(weather?.daily ?? [], {
    source: weather?.source ?? 'Open-Meteo forecast',
    origin: 'forecast',
    hasObservedSoilMoisture: false,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-mm-water-dark">
          <CloudLightning className="h-6 w-6" aria-hidden />
          Hyperlocal Climate Risk Dashboard
        </h1>
        <p className="text-sm text-mm-muted">
          Data origin: <strong>{assessment.origin}</strong> (strictly separated from observed station readings)
          {weather ? ` · Updated ${formatRelativeAge(weather.fetchedAt)}` : ''}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-mm-border bg-white p-3">
          <div className="text-xs text-mm-muted">Dry spell (7d)</div>
          <div className="text-xl font-bold">{assessment.consecutiveDryDays} days</div>
        </div>
        <div className="rounded-xl border border-mm-border bg-white p-3">
          <div className="text-xs text-mm-muted">7d Rain total</div>
          <div className="text-xl font-bold">{assessment.totalRain7dMm} mm</div>
        </div>
        <div className="rounded-xl border border-mm-border bg-white p-3">
          <div className="text-xs text-mm-muted">Sowing window</div>
          <div className="text-base font-bold capitalize text-mm-primary">{assessment.sowingWindowStatus.replace('_', ' ')}</div>
        </div>
        <div className="rounded-xl border border-mm-border bg-white p-3">
          <div className="text-xs text-mm-muted">Harvest window</div>
          <div className="text-base font-bold capitalize text-mm-primary">{assessment.harvestWindowStatus.replace('_', ' ')}</div>
        </div>
      </div>

      <section className="space-y-2">
        {assessment.risks.length === 0 ? (
          <div className="rounded-2xl border border-mm-border bg-white p-4 text-sm text-mm-muted">
            No cached weather data yet. Open the Weather tab online to fetch a live Open-Meteo 7-day forecast.
          </div>
        ) : (
          assessment.risks.map((r) => (
            <div key={r.id} className="rounded-xl border border-mm-border bg-white p-4 space-y-1 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="capitalize">{r.category.replace('_', ' ')}</strong>
                <span className="rounded-full bg-mm-water-soft px-2 py-0.5 text-[11px] font-bold text-mm-water-dark">
                  {r.origin} · {r.period}
                </span>
              </div>
              <p>{r.summary}</p>
              <p className="text-xs text-mm-muted">{r.evidence} · {r.limitation}</p>
            </div>
          ))
        )}
      </section>

      <section className="rounded-2xl border border-amber-400 bg-amber-50 p-4 text-xs text-amber-950 space-y-1">
        <div className="flex items-center gap-1.5 font-bold">
          <AlertTriangle className="h-4 w-4" aria-hidden />
          Missing Data &amp; Official Portal Links
        </div>
        <ul className="list-disc pl-5">
          {assessment.missingData.map((m, i) => <li key={i}>{m}</li>)}
        </ul>
        <div className="flex flex-wrap gap-3 pt-1">
          <a href="https://pmfby.gov.in/winds/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline font-semibold">
            WINDS Portal <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
          <a href="https://krishidss.da.gov.in/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline font-semibold">
            Krishi DSS <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        </div>
      </section>
    </div>
  );
}
