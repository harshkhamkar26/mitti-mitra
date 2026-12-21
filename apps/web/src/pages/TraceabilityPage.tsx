import { QrCode, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { buildPublicTraceabilityView, generateLotCode } from '@mitti-mitra/agri-core';
import { db, type FarmRecord, type ProduceLotRecord } from '../lib/db';
import { QrCodeImg } from '../components/QrCodeImg';

export function TraceabilityPage() {
  const [lots, setLots] = useState<ProduceLotRecord[]>([]);
  const [farm, setFarm] = useState<FarmRecord | null>(null);
  const [cropName, setCropName] = useState('Wheat');
  const [variety, setVariety] = useState('');
  const [sowingDate, setSowingDate] = useState('2026-11-10');
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().slice(0, 10));
  const [qty, setQty] = useState('10');

  const load = async () => {
    setLots(await db.produceLots.orderBy('createdAt').reverse().toArray());
    setFarm((await db.farms.toCollection().first()) ?? null);
  };

  useEffect(() => {
    load();
  }, []);

  const createLot = async () => {
    const code = generateLotCode(cropName, harvestDate, `${Date.now()}-${cropName}`);
    await db.produceLots.put({
      id: `lot_${Date.now()}`,
      lotCode: code,
      farmId: farm?.id ?? 'default',
      regionLabel: farm?.district ? `${farm.district} District, ${farm.state}` : 'India',
      cropName: cropName.trim() || 'Crop',
      variety: variety.trim(),
      sowingDate,
      harvestDate,
      quantityQtl: Math.max(0.1, Number(qty) || 1),
      events: [
        { date: sowingDate, stage: 'Sowing', description: 'Recorded sowing date.' },
        { date: harvestDate, stage: 'Harvest', description: `Lot created (${qty} qtl).` },
      ],
      createdAt: new Date().toISOString(),
    });
    setVariety('');
    await load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-mm-primary">
          <QrCode className="h-6 w-6" aria-hidden />
          Agricultural Traceability &amp; Lots
        </h1>
        <p className="text-sm text-mm-muted">
          Create produce lots with public-safe provenance views. Farmer phone, name, exact GPS, and financials are strictly stripped.
        </p>
      </div>

      <section className="rounded-xl border border-amber-400 bg-amber-50 p-3 text-xs text-amber-950 flex items-start gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" aria-hidden />
        <span>
          Self-recorded traceability only — does <strong>not</strong> imply organic, pesticide-free, or government food-safety certification.
        </span>
      </section>

      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <h2 className="font-bold text-mm-ink">Create Produce Lot</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Crop name
            <input value={cropName} onChange={(e) => setCropName(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
          </label>
          <label className="block text-sm font-semibold">
            Variety
            <input value={variety} onChange={(e) => setVariety(e.target.value)} placeholder="e.g. HD-2967" className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
          </label>
          <label className="block text-sm font-semibold">
            Sowing date
            <input type="date" value={sowingDate} onChange={(e) => setSowingDate(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
          </label>
          <label className="block text-sm font-semibold">
            Harvest date
            <input type="date" value={harvestDate} onChange={(e) => setHarvestDate(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
          </label>
          <label className="block text-sm font-semibold">
            Quantity (quintals)
            <input type="number" step="0.5" min="0.1" value={qty} onChange={(e) => setQty(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
          </label>
        </div>
        <button type="button" onClick={createLot} className="tap-target rounded-xl bg-mm-primary px-4 py-2.5 text-sm font-bold text-white">
          Generate Lot &amp; Public Provenance Page
        </button>
      </section>

      <section className="space-y-3">
        {lots.map((lot) => {
          const pub = buildPublicTraceabilityView({ ...lot, farmId: lot.farmId });
          return (
            <article key={lot.id} className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 text-sm">
                <div className="flex items-center gap-2">
                  <strong className="text-mm-primary">{pub.lotCode}</strong>
                  {lot.isDemo && <span className="rounded bg-amber-300 px-2 py-0.5 text-[10px] font-bold">DEMO</span>}
                </div>
                <p>{pub.cropName} ({pub.variety}) · {pub.quantityQtl} qtl · {pub.regionLabel}</p>
                <p className="text-xs text-mm-muted">Harvest: {pub.harvestDate} · PII stripped</p>
              </div>
              <div className="flex items-center gap-3">
                <QrCodeImg
                  value={`${window.location.origin}/lot/${encodeURIComponent(pub.lotCode)}`}
                  size={84}
                  alt={`QR code for produce lot ${pub.lotCode}`}
                />
                <Link
                  to={`/lot/${encodeURIComponent(pub.lotCode)}`}
                  className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-mm-primary px-3 py-2 text-xs font-bold text-mm-primary hover:bg-mm-leaf-soft"
                >
                  <QrCode className="h-4 w-4" aria-hidden />
                  Open Public View
                </Link>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
