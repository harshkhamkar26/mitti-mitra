import { Layers, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ALL_CROPS, convertLandArea, type LandUnit, type SoilTypeKey, type WaterNeed } from '@mitti-mitra/agri-core';
import { db, type FarmActivityRecord, type FarmRecord, type FieldRecord, type SoilReportRecord } from '../lib/db';
import { clearDemoScenario, loadIsolatedDemoScenario } from '../lib/demoMode';
import { GeoPolygonSvg } from '../components/GeoPolygonSvg';

export function DigitalTwinPage() {
  const [farm, setFarm] = useState<FarmRecord | null>(null);
  const [plots, setPlots] = useState<FieldRecord[]>([]);
  const [soilReports, setSoilReports] = useState<SoilReportRecord[]>([]);
  const [activities, setActivities] = useState<FarmActivityRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Add Plot Form
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [areaVal, setAreaVal] = useState('1');
  const [areaUnit, setAreaUnit] = useState<LandUnit>('acre');
  const [soilType, setSoilType] = useState<SoilTypeKey>('clay_loam');
  const [waterNeed, setWaterNeed] = useState<WaterNeed>('medium');
  const [cropId, setCropId] = useState('');
  const [sowingDate, setSowingDate] = useState('');
  const [geoText, setGeoText] = useState('');
  const [err, setErr] = useState<string | null>(null);

  // Log Activity Form
  const [actType, setActType] = useState<FarmActivityRecord['activityType']>('observation');
  const [actTitle, setActTitle] = useState('');
  const [actDate, setActDate] = useState(new Date().toISOString().slice(0, 10));

  const loadAll = async () => {
    const f = await db.farms.toCollection().first();
    const fls = await db.fields.toArray();
    const srs = await db.soilReports.toArray();
    const acts = await db.activities.orderBy('occurredOn').reverse().toArray();
    setFarm(f ?? null);
    setPlots(fls);
    setSoilReports(srs);
    setActivities(acts);
    if (!selectedId && fls.length > 0) setSelectedId(fls[0].id);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const totalAcres = plots.reduce((s, p) => s + (p.areaAcres || 0), 0);
  const hasDemo = plots.some((p) => p.isDemo);
  const selected = plots.find((p) => p.id === selectedId) ?? null;

  const addPlot = async () => {
    setErr(null);
    const conv = convertLandArea(Number(areaVal), areaUnit);
    if (!conv.ok) {
      setErr(conv.message);
      return;
    }
    if (geoText.trim()) {
      try {
        const g = JSON.parse(geoText);
        if (g.type !== 'Polygon') throw new Error('Must be GeoJSON Polygon');
      } catch {
        setErr('GeoJSON must be a valid {"type":"Polygon","coordinates":[...]} object or left blank.');
        return;
      }
    }
    const now = new Date().toISOString();
    const farmId = farm?.id ?? `farm_${Date.now()}`;
    const id = `plot_${Date.now()}`;
    await db.fields.put({
      id,
      farmId,
      name: name.trim() || `Plot ${plots.length + 1}`,
      areaValue: Number(areaVal),
      areaUnit,
      areaAcres: conv.acres,
      soilType,
      waterAvailability: waterNeed,
      currentCropId: cropId || undefined,
      sowingDate: sowingDate || undefined,
      geoJsonPolygon: geoText.trim() || undefined,
      updatedAt: now,
    });
    setName('');
    setGeoText('');
    setShowAdd(false);
    setSelectedId(id);
    await loadAll();
  };

  const logActivity = async () => {
    if (!actTitle.trim()) return;
    await db.activities.put({
      id: `act_${Date.now()}`,
      fieldId: selected?.id,
      activityType: actType,
      title: actTitle.trim(),
      details: selected ? `Plot: ${selected.name}` : 'Farm level',
      occurredOn: actDate,
      createdAt: new Date().toISOString(),
    });
    setActTitle('');
    await loadAll();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-mm-primary">
            <Layers className="h-6 w-6" aria-hidden />
            Farm Digital Twin
          </h1>
          <p className="text-sm text-mm-muted">
            {farm?.name ?? 'My Farm'} · {plots.length} plot(s) · <strong>{totalAcres.toFixed(2)} acres</strong> total
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!hasDemo ? (
            <button
              type="button"
              onClick={async () => {
                await loadIsolatedDemoScenario();
                await loadAll();
              }}
              className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-amber-500 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950"
            >
              <Sparkles className="h-4 w-4" aria-hidden />
              Load 2-Plot Demo
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => {
                await clearDemoScenario();
                setSelectedId(null);
                await loadAll();
              }}
              className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-800"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              Clear Demo Data
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAdd(!showAdd)}
            className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-mm-primary px-3 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add Plot
          </button>
        </div>
      </div>

      {/* Add Plot Form */}
      {showAdd && (
        <section className="rounded-2xl border border-mm-primary/40 bg-white p-4 shadow-sm space-y-3">
          <h2 className="font-bold text-mm-primary">Create New Plot</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Plot name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. East Plot" className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm font-semibold">
                Area
                <input type="number" step="0.1" value={areaVal} onChange={(e) => setAreaVal(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
              </label>
              <label className="block text-sm font-semibold">
                Unit
                <select value={areaUnit} onChange={(e) => setAreaUnit(e.target.value as LandUnit)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-2 py-2">
                  <option value="acre">Acre</option>
                  <option value="guntha">Guntha</option>
                  <option value="hectare">Hectare</option>
                </select>
              </label>
            </div>
            <label className="block text-sm font-semibold">
              Soil type
              <select value={soilType} onChange={(e) => setSoilType(e.target.value as SoilTypeKey)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
                <option value="clay">Clay (Black cotton)</option>
                <option value="clay_loam">Clay loam</option>
                <option value="loam">Loam</option>
                <option value="sandy_loam">Sandy loam</option>
                <option value="sand">Sandy</option>
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Water availability
              <select value={waterNeed} onChange={(e) => setWaterNeed(e.target.value as WaterNeed)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
                <option value="low">Low (Rainfed)</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Current crop (optional)
              <select value={cropId} onChange={(e) => setCropId(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
                <option value="">None / Fallow</option>
                {ALL_CROPS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Sowing date (optional)
              <input type="date" value={sowingDate} onChange={(e) => setSowingDate(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
            </label>
          </div>
          <label className="block text-sm font-semibold">
            Optional GeoJSON Polygon boundary
            <textarea
              value={geoText}
              onChange={(e) => setGeoText(e.target.value)}
              rows={2}
              placeholder='{"type":"Polygon","coordinates":[[[74.57,18.15],[74.58,18.15],[74.58,18.16],[74.57,18.16],[74.57,18.15]]]}'
              className="mt-1 w-full rounded-lg border border-mm-border px-3 py-2 text-xs font-mono"
            />
          </label>
          {err && <p className="text-sm text-red-700">{err}</p>}
          <button type="button" onClick={addPlot} className="tap-target rounded-xl bg-mm-primary px-5 py-2.5 font-bold text-white">
            Save Plot
          </button>
        </section>
      )}

      {/* Offline GeoJSON Map */}
      <GeoPolygonSvg
        plots={plots.map((p) => ({
          id: p.id,
          name: p.name,
          areaAcres: p.areaAcres,
          cropLabel: ALL_CROPS.find((c) => c.id === p.currentCropId)?.name,
          geoJsonPolygon: p.geoJsonPolygon,
          isDemo: p.isDemo,
        }))}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />

      {/* Plot Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {plots.map((p) => {
          const cropName = ALL_CROPS.find((c) => c.id === p.currentCropId)?.name ?? 'No crop assigned';
          const soilCount = soilReports.filter((s) => s.fieldId === p.id).length;
          const active = p.id === selectedId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={`tap-target rounded-2xl border p-4 text-left transition ${
                active ? 'border-mm-primary bg-mm-leaf-soft/50 shadow-sm' : 'border-mm-border bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-mm-ink">{p.name}</span>
                {p.isDemo && (
                  <span className="rounded bg-amber-300 px-2 py-0.5 text-[11px] font-bold text-amber-950">
                    DEMO DATA
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-mm-muted">
                {p.areaAcres} acre · {p.soilType.replace('_', ' ')} · {cropName}
              </p>
              <p className="mt-1 text-xs text-mm-soil">
                Soil reports: {soilCount} · Water: {p.waterAvailability}
                {p.sowingDate ? ` · Sown ${p.sowingDate}` : ''}
              </p>
              <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold text-mm-primary">
                <Link to="/planner" onClick={(e) => e.stopPropagation()} className="underline">Action Plan</Link>
                <Link to="/soil" onClick={(e) => e.stopPropagation()} className="underline">Soil</Link>
                <Link to="/weather" onClick={(e) => e.stopPropagation()} className="underline">Weather</Link>
                <Link to="/finance" onClick={(e) => e.stopPropagation()} className="underline">Finance</Link>
              </div>
            </button>
          );
        })}
      </section>

      {/* Farm History Timeline + Log Activity */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <h2 className="font-bold text-mm-ink">
          Farm Activity History {selected ? `(${selected.name})` : ''}
        </h2>
        <div className="flex flex-wrap gap-2">
          <select value={actType} onChange={(e) => setActType(e.target.value as FarmActivityRecord['activityType'])} className="tap-target rounded-lg border border-mm-border bg-white px-2.5 py-2 text-sm">
            <option value="observation">Observation</option>
            <option value="sowing">Sowing</option>
            <option value="irrigation">Irrigation</option>
            <option value="fertilizer">Fertilizer</option>
            <option value="spray">Spray</option>
            <option value="harvest">Harvest</option>
          </select>
          <input value={actTitle} onChange={(e) => setActTitle(e.target.value)} placeholder="Short activity note" className="tap-target flex-1 min-w-[180px] rounded-lg border border-mm-border px-3 py-2 text-sm" />
          <input type="date" value={actDate} onChange={(e) => setActDate(e.target.value)} className="tap-target rounded-lg border border-mm-border px-2.5 py-2 text-sm" />
          <button type="button" onClick={logActivity} className="tap-target rounded-xl bg-mm-primary px-4 py-2 text-sm font-semibold text-white">
            Log
          </button>
        </div>

        {activities.length === 0 ? (
          <p className="text-sm text-mm-muted">No activities logged yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {activities.map((a) => (
              <li key={a.id} className="flex justify-between gap-2 rounded-lg border border-mm-border bg-mm-bg px-3 py-2">
                <span>
                  <strong className="capitalize">{a.activityType}:</strong> {a.title}
                  {a.isDemo && <span className="ml-2 rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-bold">DEMO</span>}
                </span>
                <span className="shrink-0 text-xs text-mm-muted">{a.occurredOn}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
