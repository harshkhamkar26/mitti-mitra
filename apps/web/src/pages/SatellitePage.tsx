import { AlertTriangle, Satellite } from 'lucide-react';
import { useEffect, useState } from 'react';
import { db, type FieldRecord } from '../lib/db';
import { GeoPolygonSvg } from '../components/GeoPolygonSvg';

export function SatellitePage() {
  const [plots, setPlots] = useState<FieldRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    db.fields.toArray().then((list) => {
      setPlots(list);
      if (list.length > 0) setSelectedId(list[0].id);
    });
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-mm-water-dark">
          <Satellite className="h-6 w-6" aria-hidden />
          Satellite Crop Intelligence
        </h1>
        <p className="text-sm text-mm-muted">
          Sentinel-2 / Google Earth Engine / Sentinel Hub monitoring interface (NDVI &amp; NDWI metadata).
        </p>
      </div>

      <section className="rounded-2xl border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950 flex items-start gap-2">
        <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-700" aria-hidden />
        <div>
          <strong>Imagery status: Not configured</strong> — Satellite provider credentials (<code>SENTINEL_CLIENT_ID</code> / Google Earth Engine) are not connected on this deployment. No synthetic NDVI imagery or fake vegetation scores are displayed.
        </div>
      </section>

      <GeoPolygonSvg
        plots={plots.map((p) => ({
          id: p.id,
          name: p.name,
          areaAcres: p.areaAcres,
          geoJsonPolygon: p.geoJsonPolygon,
        }))}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />

      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-2 text-sm">
        <h2 className="font-bold text-mm-ink">Scientific Limitations &amp; Index Guide</h2>
        <ul className="list-disc pl-5 space-y-1 text-mm-muted">
          <li><strong>NDVI</strong> = (NIR − Red) / (NIR + Red). Measures green canopy density — affected by growth stage, bare soil, and clouds.</li>
          <li><strong>NDWI</strong> = (Green − NIR) / (Green + NIR) or SWIR variants. Sensitive to surface moisture &amp; canopy water content.</li>
          <li><strong>Never treat an NDVI drop as a confirmed disease.</strong> Always walk the plot physically or escalate to your KVK.</li>
          <li>Every future retrieved scene stores: acquisition date, source, resolution (e.g., 10 m Sentinel-2), cloud-cover %, and processing version.</li>
        </ul>
      </section>
    </div>
  );
}
