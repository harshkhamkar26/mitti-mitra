import { ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { buildPublicTraceabilityView, type PublicTraceabilityView } from '@mitti-mitra/agri-core';
import { db } from '../lib/db';
import { QrCodeImg } from '../components/QrCodeImg';

export function PublicLotPage() {
  const { lotCode } = useParams();
  const [lot, setLot] = useState<PublicTraceabilityView | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    db.produceLots
      .where('lotCode')
      .equals(decodeURIComponent(lotCode ?? ''))
      .first()
      .then((found) => {
        if (found) setLot(buildPublicTraceabilityView({ ...found, farmId: found.farmId }));
      })
      .finally(() => setLoading(false));
  }, [lotCode]);

  if (loading) return <div className="p-6 text-center text-sm text-mm-muted">Loading provenance…</div>;
  if (!lot) {
    return (
      <div className="rounded-2xl border border-mm-border bg-white p-6 text-center space-y-3">
        <h1 className="text-xl font-bold text-mm-ink">Lot not found on this device</h1>
        <p className="text-sm text-mm-muted">Public cross-device lookup requires the backend Postgres API.</p>
        <Link to="/traceability" className="inline-block font-semibold text-mm-primary underline">Back to Traceability</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border-2 border-mm-primary bg-white p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-mm-primary font-bold">
          <ShieldCheck className="h-6 w-6" aria-hidden />
          <span>Public-Safe Produce Provenance</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-mm-ink">{lot.lotCode}</h1>
          <QrCodeImg
            value={window.location.href}
            size={104}
            alt={`Scannable QR code for lot ${lot.lotCode}`}
          />
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div><dt className="text-xs text-mm-muted">Crop</dt><dd className="font-semibold">{lot.cropName} ({lot.variety})</dd></div>
          <div><dt className="text-xs text-mm-muted">Quantity</dt><dd className="font-semibold">{lot.quantityQtl} quintals</dd></div>
          <div><dt className="text-xs text-mm-muted">Region</dt><dd className="font-semibold">{lot.regionLabel}</dd></div>
          <div><dt className="text-xs text-mm-muted">Harvest Date</dt><dd className="font-semibold">{lot.harvestDate}</dd></div>
        </dl>
        <div className="pt-2 border-t border-mm-border space-y-1.5 text-sm">
          <h2 className="font-bold text-mm-ink">Recorded Timeline</h2>
          {lot.events.map((ev, i) => (
            <div key={i} className="flex justify-between gap-2 text-xs">
              <span><strong>{ev.stage}:</strong> {ev.description}</span>
              <span className="text-mm-muted">{ev.date}</span>
            </div>
          ))}
        </div>
        <p className="rounded-lg bg-amber-50 border border-amber-300 p-3 text-xs text-amber-950">
          {lot.certificationDisclaimer}
        </p>
        <p className="text-[11px] text-mm-muted">{lot.privacyNotice}</p>
      </div>
    </div>
  );
}
