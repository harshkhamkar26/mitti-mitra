import { Camera, ClipboardList, HelpCircle, Printer, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  SOIL_PARAMETER_KEYS,
  compareSoilReports,
  estimateSoilFromObservation,
  getSoilParameterMeta,
  rateSoilSample,
  type ProvenanceTag,
  type SoilObservationInput,
  type SoilParameterKey,
  type SoilSampleInput,
} from '@mitti-mitra/agri-core';
import { db, type SoilReportRecord } from '../lib/db';
import { apiFetch } from '../lib/api';
import { NutrientBar } from '../components/NutrientBar';
import { SpeakerButton } from '../components/SpeakerButton';

export function SoilPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'no-test' | 'manual' | 'upload' | 'results'>('no-test');
  const [history, setHistory] = useState<SoilReportRecord[]>([]);
  const [activeReport, setActiveReport] = useState<SoilReportRecord | null>(null);

  // Manual/Confirm fields
  const [values, setValues] = useState<Partial<Record<SoilParameterKey, string>>>({});
  const [tags, setTags] = useState<Partial<Record<SoilParameterKey, ProvenanceTag>>>({});

  // Upload state
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadFileName, setUploadFileName] = useState<string>('');
  const [ocrNotice, setOcrNotice] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // No-test estimate state
  const [obs, setObs] = useState<SoilObservationInput>({
    soilColor: 'black',
    textureFeel: 'sticky_clay',
    previousCrop: 'cereal',
    irrigation: 'rainfed',
  });
  const estimate = estimateSoilFromObservation(obs);

  const loadHistory = async () => {
    const list = await db.soilReports.orderBy('createdAt').reverse().toArray();
    setHistory(list);
    if (list.length > 0 && !activeReport) setActiveReport(list[0]);
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleFilePick = async (file: File | undefined) => {
    if (!file) return;
    setUploadFileName(file.name);
    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
    setOcrNotice(null);
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiFetch<{ uploaded: boolean; ocr?: { status: string; message: string } }>(
      '/api/soil/upload',
      { method: 'POST', body: fd }
    );
    setUploading(false);
    if (res.ok) {
      setOcrNotice(
        res.data.ocr?.message ??
          'File validated and saved safely. Please enter values manually on the confirm form below.'
      );
    } else {
      setOcrNotice(
        'File preview loaded safely on your phone. Automatic photo reading requires the backend OCR adapter — enter the numbers from your report below to rate and save.'
      );
    }
  };

  const saveConfirmedReport = async (sourceKind: 'manual' | 'upload_confirmed') => {
    const field = await db.fields.toCollection().first();
    const sample: SoilSampleInput = {};
    for (const key of SOIL_PARAMETER_KEYS) {
      const raw = values[key];
      if (raw !== undefined && raw.trim() !== '') {
        const num = Number(raw);
        if (Number.isFinite(num)) {
          sample[key] = {
            value: num,
            provenance: tags[key] === 'estimated' ? 'estimated' : 'measured',
          };
        }
      }
    }
    const rec: SoilReportRecord = {
      id: `soil_${Date.now()}`,
      fieldId: field?.id ?? 'default',
      sourceKind,
      createdAt: new Date().toISOString(),
      fileName: sourceKind === 'upload_confirmed' ? uploadFileName : undefined,
      sample,
    };
    await db.soilReports.put(rec);
    setActiveReport(rec);
    await loadHistory();
    setTab('results');
  };

  const saveEstimateOnly = async () => {
    const field = await db.fields.toCollection().first();
    const rec: SoilReportRecord = {
      id: `soil_est_${Date.now()}`,
      fieldId: field?.id ?? 'default',
      sourceKind: 'estimate',
      createdAt: new Date().toISOString(),
      sample: {},
      estimateSummary: `${estimate.label}: ${estimate.inferredSoilType.replace('_', ' ')} soil. ${estimate.guidanceNotes.join(' ')}`,
    };
    await db.soilReports.put(rec);
    setActiveReport(rec);
    await loadHistory();
    setTab('results');
  };

  const rating = activeReport ? rateSoilSample(activeReport.sample) : null;
  const spokenSummary = rating
    ? rating.hasAnyMeasured
      ? rating.items
          .filter((i) => i.value !== null)
          .map((i) => `${i.label} is ${i.bandLabel}.`)
          .join(' ')
      : activeReport?.estimateSummary ?? 'No measured soil numbers saved yet.'
    : '';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-mm-primary">{t('soil.title')}</h1>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
          {t('soil.reviewNote')}
        </span>
      </div>

      {/* Tabs — "I don't have a soil test" intentionally FIRST */}
      <div className="no-print flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('no-test')}
          className={`tap-target inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold ${
            tab === 'no-test' ? 'border-mm-primary bg-mm-primary text-white' : 'border-mm-border bg-white text-mm-ink'
          }`}
        >
          <HelpCircle className="h-4 w-4" aria-hidden />
          {t('soil.noTestFirst')}
        </button>
        <button
          type="button"
          onClick={() => setTab('manual')}
          className={`tap-target inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold ${
            tab === 'manual' ? 'border-mm-primary bg-mm-primary text-white' : 'border-mm-border bg-white text-mm-ink'
          }`}
        >
          <ClipboardList className="h-4 w-4" aria-hidden />
          {t('soil.manualEntry')}
        </button>
        <button
          type="button"
          onClick={() => setTab('upload')}
          className={`tap-target inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold ${
            tab === 'upload' ? 'border-mm-primary bg-mm-primary text-white' : 'border-mm-border bg-white text-mm-ink'
          }`}
        >
          <Camera className="h-4 w-4" aria-hidden />
          {t('soil.uploadReport')}
        </button>
        {activeReport && (
          <button
            type="button"
            onClick={() => setTab('results')}
            className={`tap-target inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold ${
              tab === 'results' ? 'border-mm-primary bg-mm-primary text-white' : 'border-mm-border bg-white text-mm-ink'
            }`}
          >
            Results ({history.length})
          </button>
        )}
      </div>

      {/* NO TEST PATH */}
      {tab === 'no-test' && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-mm-border bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-mm-primary">How to get a free / subsidized Soil Health Card</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
              <li>Pick <strong>8 to 10 spots</strong> in a zig-zag across one field (skip field edges and manure heaps).</li>
              <li>Clear surface leaves, dig <strong>15 cm deep</strong>, take a clean slice of soil into a clean bucket.</li>
              <li>Mix well, remove stones, take <strong>500 g</strong>, dry in shade, write your name, field & crop.</li>
              <li>Submit to your nearest <strong>Soil Testing Lab</strong> or <strong>Krishi Vigyan Kendra (KVK)</strong>. Official portal: <a href="https://soilhealth.dac.gov.in" target="_blank" rel="noreferrer" className="font-semibold text-mm-primary underline">soilhealth.dac.gov.in</a>.</li>
            </ol>
          </section>

          <section className="space-y-4 rounded-2xl border-2 border-amber-400 bg-amber-50/60 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-amber-950">Quick visual estimate (coarse guidance)</h2>
              <span className="rounded-full bg-amber-200 px-3 py-1 text-xs font-bold text-amber-950">
                {t('soil.estimateWarning')}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-sm font-semibold">
                Soil colour
                <select value={obs.soilColor} onChange={(e) => setObs({ ...obs, soilColor: e.target.value as SoilObservationInput['soilColor'] })} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
                  <option value="black">Black</option>
                  <option value="brown">Brown</option>
                  <option value="red">Red</option>
                  <option value="light_sandy">Light / Sandy</option>
                </select>
              </label>
              <label className="block text-sm font-semibold">
                Feel when moist
                <select value={obs.textureFeel} onChange={(e) => setObs({ ...obs, textureFeel: e.target.value as SoilObservationInput['textureFeel'] })} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
                  <option value="sticky_clay">Sticky (Clay)</option>
                  <option value="crumbly_loam">Crumbly (Loam)</option>
                  <option value="gritty_sand">Gritty (Sandy)</option>
                </select>
              </label>
              <label className="block text-sm font-semibold">
                Previous crop
                <select value={obs.previousCrop} onChange={(e) => setObs({ ...obs, previousCrop: e.target.value as SoilObservationInput['previousCrop'] })} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
                  <option value="cereal">Cereal (Wheat/Rice/Maize)</option>
                  <option value="legume">Pulse / Legume (Soybean/Tur/Gram)</option>
                  <option value="cotton_oilseed">Cotton / Oilseed</option>
                  <option value="unknown">Not sure</option>
                </select>
              </label>
              <label className="block text-sm font-semibold">
                Irrigation
                <select value={obs.irrigation} onChange={(e) => setObs({ ...obs, irrigation: e.target.value as SoilObservationInput['irrigation'] })} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
                  <option value="rainfed">Rainfed</option>
                  <option value="irrigated">Irrigated</option>
                </select>
              </label>
            </div>

            <div className="rounded-xl bg-white p-4 text-sm space-y-2 border border-amber-300">
              <p className="font-bold text-amber-950">
                Likely soil texture: {estimate.inferredSoilType.replace('_', ' ')} ({estimate.label})
              </p>
              <ul className="list-disc pl-5 space-y-1">
                {estimate.guidanceNotes.map((g, i) => <li key={i}>{g}</li>)}
              </ul>
              <p className="text-xs text-mm-muted">{estimate.limitations}</p>
            </div>

            <button
              type="button"
              onClick={saveEstimateOnly}
              className="tap-target rounded-xl bg-mm-primary px-5 py-3 font-bold text-white"
            >
              Save coarse estimate (no fake numbers)
            </button>
          </section>
        </div>
      )}

      {/* MANUAL ENTRY */}
      {tab === 'manual' && (
        <section className="space-y-4 rounded-2xl border border-mm-border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-mm-primary">Enter your Soil Health Card values</h2>
          <p className="text-sm text-mm-muted">Leave any parameter blank if your report does not show it. Blank items stay &ldquo;Not available&rdquo;.</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {SOIL_PARAMETER_KEYS.map((key) => {
              const meta = getSoilParameterMeta(key);
              return (
                <div key={key} className="rounded-lg border border-mm-border p-3">
                  <label htmlFor={`soil-${key}`} className="block text-sm font-semibold">
                    {meta.label} <span className="text-xs text-mm-muted">({meta.unit})</span>
                  </label>
                  <input
                    id={`soil-${key}`}
                    type="number"
                    step="any"
                    value={values[key] ?? ''}
                    onChange={(e) => {
                      setValues({ ...values, [key]: e.target.value });
                      setTags({ ...tags, [key]: 'measured' });
                    }}
                    placeholder="Leave blank if not on card"
                    className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-1.5"
                  />
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => saveConfirmedReport('manual')}
            className="tap-target w-full rounded-xl bg-mm-primary px-5 py-3.5 text-lg font-bold text-white"
          >
            {t('soil.saveConfirmed')}
          </button>
        </section>
      )}

      {/* UPLOAD + MANDATORY CONFIRM SCREEN */}
      {tab === 'upload' && (
        <section className="space-y-4 rounded-2xl border border-mm-border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-mm-primary">Upload &amp; Confirm Soil Health Card</h2>
          <label className="tap-target flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-mm-primary/50 bg-mm-leaf-soft/40 p-6 text-center hover:bg-mm-leaf-soft">
            <Upload className="h-8 w-8 text-mm-primary" aria-hidden />
            <span className="font-semibold text-mm-primary">
              {uploading ? 'Checking file…' : uploadFileName || 'Tap to choose JPEG, PNG, or PDF report'}
            </span>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0])}
            />
          </label>

          {ocrNotice && (
            <div className="rounded-lg border border-mm-saffron/50 bg-mm-saffron-soft p-3 text-sm text-mm-ink">
              {ocrNotice}
            </div>
          )}

          {/* Side-by-side Mandatory Confirm View */}
          {(uploadFileName || previewUrl) && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-mm-border bg-mm-bg p-3">
                <div className="mb-2 text-sm font-bold">Original report preview</div>
                {previewUrl ? (
                  <img src={previewUrl} alt="Uploaded soil report preview" className="max-h-96 w-full rounded object-contain" />
                ) : (
                  <p className="text-sm text-mm-muted">PDF selected: {uploadFileName}</p>
                )}
              </div>
              <div className="space-y-2">
                <div className="text-sm font-bold">Confirm values (editable — nothing saved as measured until you confirm)</div>
                {SOIL_PARAMETER_KEYS.slice(0, 6).map((key) => {
                  const meta = getSoilParameterMeta(key);
                  return (
                    <div key={key} className="flex items-center gap-2">
                      <label htmlFor={`confirm-${key}`} className="w-36 text-xs font-semibold">{meta.label}</label>
                      <input
                        id={`confirm-${key}`}
                        type="number"
                        step="any"
                        value={values[key] ?? ''}
                        onChange={(e) => {
                          setValues({ ...values, [key]: e.target.value });
                          setTags({ ...tags, [key]: 'measured' });
                        }}
                        className="tap-target flex-1 rounded-lg border border-mm-border px-2 py-1 text-sm"
                        placeholder={meta.unit}
                      />
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => saveConfirmedReport('upload_confirmed')}
                  className="tap-target mt-2 w-full rounded-xl bg-mm-primary px-4 py-3 font-bold text-white"
                >
                  Confirm &amp; Save Measured Values
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* RESULTS & PRINTABLE PDF */}
      {tab === 'results' && activeReport && rating && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-mm-border bg-white p-4">
            <div>
              <h2 className="text-lg font-bold text-mm-primary">
                {activeReport.sourceKind === 'estimate'
                  ? t('soil.estimateWarning')
                  : 'Soil Health Rating'}
              </h2>
              <p className="text-xs text-mm-muted">
                Saved {new Date(activeReport.createdAt).toLocaleString()} · Source: {rating.sourceName}
              </p>
            </div>
            <div className="no-print flex items-center gap-2">
              <SpeakerButton text={spokenSummary} />
              <button
                type="button"
                onClick={() => window.print()}
                className="tap-target inline-flex items-center gap-1.5 rounded-full border border-mm-border bg-white px-3 py-1.5 text-sm font-semibold text-mm-ink"
              >
                <Printer className="h-4 w-4" aria-hidden />
                {t('soil.printReport')}
              </button>
            </div>
          </div>

          {activeReport.sourceKind === 'estimate' ? (
            <div className="rounded-xl border-2 border-amber-400 bg-amber-50 p-4 text-sm">
              <p className="font-bold text-amber-950">{activeReport.estimateSummary}</p>
              <p className="mt-2 text-xs text-amber-900">
                No nutrient values are displayed because no laboratory test was performed.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {rating.items.map((item) => (
                <NutrientBar key={item.parameter} item={item} />
              ))}
            </div>
          )}

          {history.length > 1 && (
            <>
              {(() => {
                const prevReport = history.find((h) => h.id !== activeReport.id);
                if (!prevReport || activeReport.sourceKind === 'estimate' || prevReport.sourceKind === 'estimate') return null;
                const rows = compareSoilReports(prevReport.sample, activeReport.sample).filter(
                  (r) => r.previousValue !== null || r.currentValue !== null
                );
                if (rows.length === 0) return null;
                return (
                  <div className="rounded-2xl border border-mm-border bg-white p-4">
                    <h3 className="mb-2 font-bold text-mm-primary">
                      Comparison vs previous report ({new Date(prevReport.createdAt).toLocaleDateString()})
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-mm-border text-xs text-mm-muted">
                            <th className="py-1.5 pr-3">Parameter</th>
                            <th className="py-1.5 pr-3">Previous</th>
                            <th className="py-1.5 pr-3">Current</th>
                            <th className="py-1.5">Change</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r) => (
                            <tr key={r.parameter} className="border-b border-stone-100">
                              <td className="py-1.5 pr-3 font-medium">{r.label}</td>
                              <td className="py-1.5 pr-3">{r.previousValue ?? '—'}</td>
                              <td className="py-1.5 pr-3 font-semibold">{r.currentValue ?? '—'}</td>
                              <td className="py-1.5">
                                {r.delta !== null
                                  ? `${r.delta > 0 ? '↑ +' : r.delta < 0 ? '↓ ' : '→ '}${r.delta} ${r.unit}`
                                  : 'N/A'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

              <div className="no-print rounded-2xl border border-mm-border bg-white p-4">
                <h3 className="font-bold text-mm-ink">{t('soil.history')}</h3>
                <ul className="mt-2 space-y-2">
                  {history.map((h) => (
                    <li key={h.id}>
                      <button
                        type="button"
                        onClick={() => setActiveReport(h)}
                        className={`tap-target w-full rounded-lg border px-3 py-2 text-left text-sm ${
                          h.id === activeReport.id
                            ? 'border-mm-primary bg-mm-leaf-soft font-semibold'
                            : 'border-mm-border bg-white'
                        }`}
                      >
                        {new Date(h.createdAt).toLocaleDateString()} — {h.sourceKind.replace('_', ' ')}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          <p className="text-xs text-mm-muted">
            Disclaimer: Reference thresholds from {rating.sourceName} ({rating.sourceUrl}), retrieved {rating.retrievedDate}, status: {rating.reviewStatus}. Confirm fertilizer changes with your KVK.
          </p>
        </section>
      )}
    </div>
  );
}
