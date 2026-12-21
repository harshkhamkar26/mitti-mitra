import { Calculator, ExternalLink, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import mspData from '../../../../reference-data/msp.json';
import schemesData from '../../../../reference-data/schemes.json';
import { apiFetch } from '../lib/api';

interface MandiRow {
  state: string;
  district: string;
  market: string;
  commodity: string;
  arrivalDate: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
}

export function MarketSchemesPage() {
  const [commodity, setCommodity] = useState('Wheat');
  const [mandiMsg, setMandiMsg] = useState<string | null>(null);
  const [records, setRecords] = useState<MandiRow[]>([]);
  const [loading, setLoading] = useState(false);

  // Interactive MSP comparison calculator (pure client-side math — zero fake prices)
  const [cmpCropId, setCmpCropId] = useState(mspData.entries[0].cropId);
  const [offeredPrice, setOfferedPrice] = useState('');
  const [quantityQtl, setQuantityQtl] = useState('10');

  const fetchMandi = async () => {
    setLoading(true);
    setMandiMsg(null);
    const res = await apiFetch<{
      live: { status: string; records: MandiRow[]; error?: string };
    }>(`/api/mandi?commodity=${encodeURIComponent(commodity)}`);
    setLoading(false);
    if (!res.ok) {
      setMandiMsg(
        'Live Agmarknet auction prices need the backend API with DATA_GOV_API_KEY. Verified official PIB MSP rates and the MSP comparison calculator work live below.'
      );
      setRecords([]);
      return;
    }
    if (res.data.live.status !== 'ok') {
      setMandiMsg(res.data.live.error ?? 'Live mandi prices are not configured yet (requires DATA_GOV_API_KEY).');
      setRecords([]);
      return;
    }
    setRecords(res.data.live.records);
    if (res.data.live.records.length === 0) {
      setMandiMsg('No mandi records returned for this commodity today.');
    }
  };

  useEffect(() => {
    fetchMandi();
  }, []);

  const selectedMsp = mspData.entries.find((m) => m.cropId === cmpCropId) ?? mspData.entries[0];
  const offeredNum = Number(offeredPrice);
  const qtyNum = Number(quantityQtl);
  const hasComparison = offeredPrice.trim() !== '' && Number.isFinite(offeredNum) && offeredNum > 0;
  const diffPerQtl = hasComparison ? offeredNum - selectedMsp.mspPerQuintalInr : 0;
  const totalDiff = hasComparison && Number.isFinite(qtyNum) && qtyNum > 0 ? diffPerQtl * qtyNum : 0;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-mm-primary">Market Prices &amp; Schemes</h1>

      {/* Interactive Offer vs Official MSP Calculator */}
      <section className="rounded-2xl border border-mm-leaf/50 bg-mm-leaf-soft/50 p-4 shadow-sm space-y-3">
        <h2 className="flex items-center gap-2 font-bold text-mm-primary">
          <Calculator className="h-5 w-5" aria-hidden />
          Compare Buyer Offer vs Official MSP
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block text-sm font-semibold">
            Crop
            <select value={cmpCropId} onChange={(e) => setCmpCropId(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
              {mspData.entries.map((m) => (
                <option key={`${m.cropId}-${m.season}`} value={m.cropId}>
                  {m.name} (MSP ₹{m.mspPerQuintalInr})
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Price offered (₹/quintal)
            <input type="number" min="0" value={offeredPrice} onChange={(e) => setOfferedPrice(e.target.value)} placeholder={`e.g. ${selectedMsp.mspPerQuintalInr}`} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2" />
          </label>
          <label className="block text-sm font-semibold">
            Quantity (quintals)
            <input type="number" min="0" step="0.5" value={quantityQtl} onChange={(e) => setQuantityQtl(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2" />
          </label>
        </div>
        {hasComparison && (
          <div className="rounded-xl bg-white p-3 text-sm font-semibold">
            {diffPerQtl >= 0 ? (
              <span className="text-mm-primary">
                ₹{offeredNum}/qtl is ₹{Math.abs(diffPerQtl).toFixed(0)}/qtl ABOVE official MSP (₹{selectedMsp.mspPerQuintalInr}/qtl). Total extra: +₹{Math.abs(totalDiff).toLocaleString('en-IN')}.
              </span>
            ) : (
              <span className="text-amber-900">
                ₹{offeredNum}/qtl is ₹{Math.abs(diffPerQtl).toFixed(0)}/qtl BELOW official MSP (₹{selectedMsp.mspPerQuintalInr}/qtl). Total shortfall: −₹{Math.abs(totalDiff).toLocaleString('en-IN')}.
              </span>
            )}
          </div>
        )}
      </section>

      {/* Live Mandi Prices */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-mm-ink">Live Mandi Prices (Agmarknet / data.gov.in)</h2>
          <div className="flex gap-2">
            <select
              value={commodity}
              onChange={(e) => setCommodity(e.target.value)}
              className="tap-target rounded-lg border border-mm-border bg-white px-3 py-1.5 text-sm"
            >
              <option value="Wheat">Wheat</option>
              <option value="Soyabean">Soyabean</option>
              <option value="Cotton">Cotton</option>
              <option value="Onion">Onion</option>
              <option value="Paddy">Paddy</option>
              <option value="Gram">Gram</option>
            </select>
            <button
              type="button"
              onClick={fetchMandi}
              className="tap-target inline-flex items-center gap-1 rounded-lg bg-mm-primary px-3 py-1.5 text-sm font-semibold text-white"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />
              Check
            </button>
          </div>
        </div>

        {mandiMsg && (
          <div className="rounded-xl border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950">
            {mandiMsg}
          </div>
        )}

        {records.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-mm-border text-xs text-mm-muted">
                  <th className="py-2 pr-3">Mandi</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2">Modal ₹/qtl</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r, i) => (
                  <tr key={i} className="border-b border-stone-100">
                    <td className="py-2 pr-3">{r.market}, {r.district}</td>
                    <td className="py-2 pr-3">{r.arrivalDate}</td>
                    <td className="py-2 font-bold">₹{r.modalPrice}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-mm-muted">
          Note: Prices may differ at your local mandi based on moisture, grade, and arrivals. Treat trends as information, not a guaranteed outcome.
        </p>
      </section>

      {/* Official PIB MSP Reference */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <h2 className="font-bold text-mm-ink">Official MSP Reference (PIB, Govt. of India)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-mm-border text-xs text-mm-muted">
                <th className="py-2 pr-3">Crop</th>
                <th className="py-2 pr-3">Season</th>
                <th className="py-2 pr-3">MSP ₹/qtl</th>
                <th className="py-2">PIB Date</th>
              </tr>
            </thead>
            <tbody>
              {mspData.entries.map((m) => (
                <tr key={`${m.cropId}-${m.season}`} className="border-b border-stone-100">
                  <td className="py-2 pr-3 font-semibold">{m.name}</td>
                  <td className="py-2 pr-3">{m.season}</td>
                  <td className="py-2 pr-3 font-bold text-mm-primary">₹{m.mspPerQuintalInr}</td>
                  <td className="py-2 text-xs text-mm-muted">{m.releaseDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-mm-muted">
          Source: <a href={mspData.sourceUrl} target="_blank" rel="noreferrer" className="underline text-mm-primary">{mspData.sourceName}</a> · Retrieved {mspData.retrievedDate} · Review status: {mspData.reviewStatus}
        </p>
      </section>

      {/* Official Government Schemes */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-mm-primary">Government Schemes</h2>
        {schemesData.schemes.map((s) => (
          <article key={s.id} className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="font-bold text-mm-ink">{s.name}</h3>
              <span className="text-xs text-mm-muted">Verified: {s.lastVerifiedDate}</span>
            </div>
            <p className="text-sm">{s.summary}</p>
            <p className="text-xs text-mm-muted">
              <strong>Documents:</strong> {s.documents.join(', ')}
            </p>
            <p className="text-xs text-mm-muted">{s.note}</p>
            <a
              href={s.officialUrl}
              target="_blank"
              rel="noreferrer"
              className="tap-target inline-flex items-center gap-1.5 text-sm font-semibold text-mm-primary underline"
            >
              Official Portal <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
          </article>
        ))}
      </section>
    </div>
  );
}
