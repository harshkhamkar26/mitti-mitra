import { AlertTriangle, CalendarPlus, CheckCircle2, HelpCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  recommendCrops,
  type CropSeason,
  type SoilTypeKey,
  type WaterNeed,
} from '@mitti-mitra/agri-core';
import { db } from '../lib/db';

export function CropsPage() {
  const [season, setSeason] = useState<CropSeason>('rabi');
  const [soilType, setSoilType] = useState<SoilTypeKey>('clay_loam');
  const [water, setWater] = useState<WaterNeed>('medium');
  const [phInput, setPhInput] = useState('');
  const [tempInput, setTempInput] = useState('');

  useEffect(() => {
    (async () => {
      const fl = await db.fields.toCollection().first();
      if (fl) {
        setSoilType(fl.soilType);
        setWater(fl.waterAvailability);
      }
      const sr = await db.soilReports.orderBy('createdAt').last();
      if (sr?.sample.ph?.value != null) {
        setPhInput(String(sr.sample.ph.value));
      }
      const wc = await db.weatherCache.toCollection().first();
      if (wc?.current) {
        setTempInput(String(Math.round(wc.current.tempC)));
      }
    })();
  }, []);

  const rec = recommendCrops({
    season,
    soilType,
    availableWater: water,
    soilPh: phInput.trim() !== '' ? Number(phInput) : null,
    avgTempC: tempInput.trim() !== '' ? Number(tempInput) : null,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-mm-primary">Crop Recommendation</h1>
        <p className="text-sm text-mm-muted">{rec.disclaimer}</p>
      </div>

      <section className="grid grid-cols-1 gap-3 rounded-2xl border border-mm-border bg-white p-4 shadow-sm sm:grid-cols-3">
        <label className="block text-sm font-semibold">
          Season
          <select value={season} onChange={(e) => setSeason(e.target.value as CropSeason)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
            <option value="kharif">Kharif (Monsoon)</option>
            <option value="rabi">Rabi (Winter)</option>
            <option value="zaid">Zaid (Summer)</option>
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Soil type
          <select value={soilType} onChange={(e) => setSoilType(e.target.value as SoilTypeKey)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
            <option value="clay">Clay (Black cotton)</option>
            <option value="clay_loam">Clay loam</option>
            <option value="loam">Loam</option>
            <option value="silt_loam">Silt loam</option>
            <option value="sandy_loam">Sandy loam</option>
            <option value="sand">Sandy</option>
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Water availability
          <select value={water} onChange={(e) => setWater(e.target.value as WaterNeed)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
            <option value="low">Low (Rainfed)</option>
            <option value="medium">Medium</option>
            <option value="high">High (Assured)</option>
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Measured soil pH (optional)
          <input type="number" step="0.1" value={phInput} onChange={(e) => setPhInput(e.target.value)} placeholder="Leave blank if unknown" className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
        </label>
        <label className="block text-sm font-semibold">
          Avg temp °C (optional)
          <input type="number" value={tempInput} onChange={(e) => setTempInput(e.target.value)} placeholder="Leave blank if unknown" className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
        </label>
      </section>

      <div className="space-y-3">
        {rec.results.map(({ crop, score, confidence, goodSummary, riskSummary, missingSummary }) => (
          <article key={crop.id} className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-mm-ink">{crop.name}</h2>
                <p className="text-xs text-mm-muted">
                  Duration: ~{crop.durationDays} days · Water need: {crop.waterNeed} · Sowing months: {crop.sowingMonths.join(', ')}
                </p>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-mm-primary">{score}% match</div>
                <div className="text-xs font-semibold text-mm-muted">Confidence: {confidence}</div>
              </div>
            </div>

            <div className="mt-3 space-y-1 text-sm">
              {goodSummary.map((g, i) => (
                <div key={i} className="flex items-start gap-1.5 text-mm-primary">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span>{g}</span>
                </div>
              ))}
              {riskSummary.map((r, i) => (
                <div key={i} className="flex items-start gap-1.5 text-amber-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span>{r}</span>
                </div>
              ))}
              {missingSummary.map((m, i) => (
                <div key={i} className="flex items-start gap-1.5 text-stone-600">
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span>{m}</span>
                </div>
              ))}
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-mm-muted">
                Cost/acre: <strong>Not available</strong> ({crop.costNote}) · Main risks: {crop.mainRisks.join(', ')} ·{' '}
                <a href={crop.sourceUrl} target="_blank" rel="noreferrer" className="underline text-mm-primary">Source</a>
              </p>
              <Link
                to={`/fertilizer?crop=${encodeURIComponent(crop.id)}`}
                className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-mm-primary px-3 py-1.5 text-xs font-semibold text-mm-primary hover:bg-mm-leaf-soft"
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden />
                Plan Fertilizer &amp; Calendar
              </Link>
            </div>
          </article>
        ))}
      </div>

      <p className="text-xs text-mm-muted">
        Dataset review status: <strong>{rec.reviewStatus}</strong> · Retrieved {rec.retrievedDate}.
      </p>
    </div>
  );
}
