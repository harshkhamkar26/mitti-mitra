import { Calculator, ExternalLink, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { computeNetRealization } from '@mitti-mitra/agri-core';
import mspData from '../../../../reference-data/msp.json';
import schemesData from '../../../../reference-data/schemes.json';
import { apiFetch } from '../lib/api';
import { db, type BuyerOfferRecord, type SchemeAppRecord } from '../lib/db';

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
  const [transportCost, setTransportCost] = useState('0');
  const [handlingCost, setHandlingCost] = useState('0');
  const [buyerLabel, setBuyerLabel] = useState('');
  const [savedOffers, setSavedOffers] = useState<BuyerOfferRecord[]>([]);
  const [schemeApps, setSchemeApps] = useState<SchemeAppRecord[]>([]);

  const loadOffers = async () => {
    setSavedOffers(await db.buyerOffers.toArray());
    setSchemeApps(await db.schemeApps.toArray());
  };
  useEffect(() => {
    loadOffers();
  }, []);

  const toggleSchemeDoc = async (schemeId: string, doc: string) => {
    const existing = schemeApps.find((a) => a.schemeId === schemeId);
    const docs = existing?.checkedDocs ?? [];
    const next = docs.includes(doc) ? docs.filter((d) => d !== doc) : [...docs, doc];
    await db.schemeApps.put({
      id: existing?.id ?? `sch_${schemeId}`,
      schemeId,
      status: existing?.status ?? 'preparing_docs',
      checkedDocs: next,
      updatedAt: new Date().toISOString(),
    });
    setSchemeApps(await db.schemeApps.toArray());
  };

  const setSchemeStatus = async (schemeId: string, status: SchemeAppRecord['status']) => {
    const existing = schemeApps.find((a) => a.schemeId === schemeId);
    await db.schemeApps.put({
      id: existing?.id ?? `sch_${schemeId}`,
      schemeId,
      status,
      checkedDocs: existing?.checkedDocs ?? [],
      updatedAt: new Date().toISOString(),
    });
    setSchemeApps(await db.schemeApps.toArray());
  };

  const saveOffer = async () => {
    const p = Number(offeredPrice);
    if (!Number.isFinite(p) || p <= 0) return;
    await db.buyerOffers.put({
      id: `offer_${Date.now()}`,
      commodity: selectedMsp.name,
      buyerLabel: buyerLabel.trim() || 'Recorded Buyer Offer',
      offeredPricePerQtl: p,
      quantityQtl: Math.max(0.5, Number(quantityQtl) || 1),
      transportCostInr: Math.max(0, Number(transportCost) || 0),
      handlingCostInr: Math.max(0, Number(handlingCost) || 0),
      offeredOn: new Date().toISOString().slice(0, 10),
    });
    setBuyerLabel('');
    await loadOffers();
  };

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
  const netReal = hasComparison
    ? computeNetRealization({
        offeredPricePerQtl: offeredNum,
        quantityQtl: Number.isFinite(qtyNum) && qtyNum > 0 ? qtyNum : 1,
        transportCostInr: Number(transportCost) || 0,
        handlingCostInr: Number(handlingCost) || 0,
        mspPerQtl: selectedMsp.mspPerQuintalInr,
      })
    : null;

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
          <label className="block text-sm font-semibold">
            Transport cost (₹ total)
            <input type="number" min="0" value={transportCost} onChange={(e) => setTransportCost(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2" />
          </label>
          <label className="block text-sm font-semibold">
            Handling cost (₹ total)
            <input type="number" min="0" value={handlingCost} onChange={(e) => setHandlingCost(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2" />
          </label>
          <label className="block text-sm font-semibold">
            Buyer label (optional)
            <input value={buyerLabel} onChange={(e) => setBuyerLabel(e.target.value)} placeholder="e.g. Local Mandi Agent" className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2" />
          </label>
        </div>
        {hasComparison && netReal && (
          <div className="rounded-xl bg-white p-3 text-sm space-y-2">
            <div className="font-semibold">
              Effective net realization: <strong>₹{netReal.effectivePricePerQtlInr}/qtl</strong> (Gross ₹{netReal.grossInr.toLocaleString('en-IN')} − Deductions ₹{netReal.deductionsInr.toLocaleString('en-IN')} = Net ₹{netReal.netTotalInr.toLocaleString('en-IN')})
            </div>
            {netReal.vsMspPerQtlInr !== null && (
              <div className={netReal.vsMspPerQtlInr >= 0 ? 'text-mm-primary font-semibold' : 'text-amber-900 font-semibold'}>
                {netReal.vsMspPerQtlInr >= 0
                  ? `₹${Math.abs(netReal.vsMspPerQtlInr).toFixed(0)}/qtl ABOVE official MSP (₹${selectedMsp.mspPerQuintalInr}/qtl).`
                  : `₹${Math.abs(netReal.vsMspPerQtlInr).toFixed(0)}/qtl BELOW official MSP (₹${selectedMsp.mspPerQuintalInr}/qtl).`}
              </div>
            )}
            <button type="button" onClick={saveOffer} className="tap-target rounded-lg bg-mm-primary px-3 py-1.5 text-xs font-bold text-white">
              Save Buyer Offer for Comparison
            </button>
          </div>
        )}
        {savedOffers.length > 0 && (
          <div className="space-y-1 text-xs">
            <strong>Saved buyer offers ({savedOffers.length}):</strong>
            {savedOffers.map((o) => {
              const nr = computeNetRealization(o);
              return (
                <div key={o.id} className="flex justify-between rounded bg-white px-2.5 py-1.5 border border-mm-border">
                  <span>{o.buyerLabel} — {o.commodity} ({o.quantityQtl} qtl) {o.isDemo && <strong className="text-amber-800">[DEMO]</strong>}</span>
                  <strong>Net ₹{nr.effectivePricePerQtlInr}/qtl</strong>
                </div>
              );
            })}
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
        <h2 className="text-lg font-bold text-mm-primary">Government Scheme Preparation Assistant</h2>
        {schemesData.schemes.map((s) => {
          const appRec = schemeApps.find((a) => a.schemeId === s.id);
          const checked = appRec?.checkedDocs ?? [];
          const missingCount = s.documents.filter((d) => !checked.includes(d)).length;
          return (
            <article key={s.id} className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="font-bold text-mm-ink">{s.name}</h3>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Application status for ${s.name}`}
                    value={appRec?.status ?? 'not_started'}
                    onChange={(e) => setSchemeStatus(s.id, e.target.value as SchemeAppRecord['status'])}
                    className="rounded-lg border border-mm-border bg-mm-bg px-2 py-1 text-xs font-semibold"
                  >
                    <option value="not_started">Not started</option>
                    <option value="preparing_docs">Preparing docs</option>
                    <option value="submitted">Submitted</option>
                    <option value="verified">Verified</option>
                  </select>
                  <span className="text-xs text-mm-muted">Verified: {s.lastVerifiedDate}</span>
                </div>
              </div>
              <p className="text-sm">{s.summary}</p>
              <div className="rounded-xl bg-mm-bg p-3 space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span>Document checklist</span>
                  <span className={missingCount > 0 ? 'text-amber-900' : 'text-mm-primary'}>
                    {missingCount > 0 ? `${missingCount} missing` : 'All ready'}
                  </span>
                </div>
                {s.documents.map((doc) => (
                  <label key={doc} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked.includes(doc)}
                      onChange={() => toggleSchemeDoc(s.id, doc)}
                      className="h-4 w-4 accent-mm-primary"
                    />
                    <span className={checked.includes(doc) ? 'line-through text-mm-muted' : ''}>{doc}</span>
                  </label>
                ))}
              </div>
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
          );
        })}
      </section>
    </div>
  );
}
