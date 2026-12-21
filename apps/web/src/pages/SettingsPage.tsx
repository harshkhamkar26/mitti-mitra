import { CheckCircle2, Download, Phone, RefreshCw, Save, Server, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { convertLandArea, type SoilTypeKey, type WaterNeed } from '@mitti-mitra/agri-core';
import { apiFetch } from '../lib/api';
import { db, eraseAllLocalData, exportAllData, type FarmRecord, type FieldRecord } from '../lib/db';
import { flushSyncQueue } from '../lib/syncClient';
import { LANGUAGE_OPTIONS } from '../lib/i18n';
import { DISTRICT_PRESETS, STATES } from '../lib/locations';

interface ProviderStatusItem {
  name: string;
  status: string;
  detail: string;
}

const CLIENT_MODULES = [
  { name: 'Weather (Open-Meteo direct)', status: 'live', detail: 'Live no-key forecast + offline IndexedDB cache.' },
  { name: 'Agronomy Engine (agri-core)', status: 'live', detail: 'SHC rating, crop scoring, FAO-56 water balance, MPKV/PDKV RDF, ledger parser.' },
  { name: 'Baburao Local Reference RAG', status: 'live', detail: 'Cited official ICAR/SHC/FAO/IMD notes work offline & online.' },
  { name: 'Offline Storage (Dexie IndexedDB)', status: 'live', detail: 'Farms, soil reports, tasks, ledger, chats persist on-device.' },
  { name: 'Voice STT / TTS (Web Speech)', status: 'live', detail: 'Depends on browser & installed device voice pack.' },
];

export function SettingsPage({ onReset }: { onReset: () => void }) {
  const { i18n } = useTranslation();
  const [providers, setProviders] = useState<ProviderStatusItem[]>([]);
  const [apiConnected, setApiConnected] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const runSync = async () => {
    setSyncing(true);
    const res = await flushSyncQueue();
    setSyncing(false);
    setSyncMsg(res.message);
  };

  // Edit farm/field state
  const [farm, setFarm] = useState<FarmRecord | null>(null);
  const [field, setField] = useState<FieldRecord | null>(null);
  const [farmName, setFarmName] = useState('');
  const [stateName, setStateName] = useState('Maharashtra');
  const [district, setDistrict] = useState('Pune');
  const [village, setVillage] = useState('');
  const [acres, setAcres] = useState('2');
  const [soilType, setSoilType] = useState<SoilTypeKey>('clay_loam');
  const [waterNeed, setWaterNeed] = useState<WaterNeed>('medium');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const f = await db.farms.toCollection().first();
      const fl = await db.fields.toCollection().first();
      if (f) {
        setFarm(f);
        setFarmName(f.name);
        setStateName(f.state);
        setDistrict(f.district);
        setVillage(f.village);
      }
      if (fl) {
        setField(fl);
        setAcres(String(fl.areaAcres));
        setSoilType(fl.soilType);
        setWaterNeed(fl.waterAvailability);
      }
    })();

    apiFetch<{ providers: ProviderStatusItem[] }>('/api/status').then((res) => {
      if (res.ok && Array.isArray(res.data?.providers)) {
        setApiConnected(true);
        setProviders(res.data.providers);
      } else {
        setApiConnected(false);
      }
    });
  }, []);

  const saveFarmEdits = async () => {
    setSavedNotice(null);
    const areaVal = Number(acres);
    const conv = convertLandArea(areaVal, 'acre');
    if (!conv.ok) {
      setSavedNotice(conv.message);
      return;
    }
    const preset =
      DISTRICT_PRESETS.find((d) => d.state === stateName && d.district === district) ??
      DISTRICT_PRESETS.find((d) => d.state === stateName);
    const now = new Date().toISOString();
    const farmId = farm?.id ?? `farm_${Date.now()}`;
    await db.farms.put({
      id: farmId,
      name: farmName.trim() || 'My Farm',
      state: stateName,
      district,
      village: village.trim(),
      latitude: preset?.lat ?? farm?.latitude ?? 18.52,
      longitude: preset?.lon ?? farm?.longitude ?? 73.86,
      updatedAt: now,
    });
    await db.fields.put({
      id: field?.id ?? `field_${Date.now()}`,
      farmId,
      name: field?.name ?? 'Main Field',
      areaValue: areaVal,
      areaUnit: 'acre',
      areaAcres: conv.acres,
      soilType,
      waterAvailability: waterNeed,
      updatedAt: now,
    });
    setSavedNotice('Farm details saved on this device.');
  };

  const handleExport = async () => {
    const data = await exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mitti-mitra-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleErase = async () => {
    await eraseAllLocalData();
    onReset();
  };

  const stateDistricts = DISTRICT_PRESETS.filter((d) => d.state === stateName);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-mm-primary">Settings, Privacy &amp; System Status</h1>

      {/* Edit Farm & Field */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <h2 className="font-bold text-mm-ink">Edit Farm &amp; Field</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Farm name
            <input value={farmName} onChange={(e) => setFarmName(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
          </label>
          <label className="block text-sm font-semibold">
            Village (optional)
            <input value={village} onChange={(e) => setVillage(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
          </label>
          <label className="block text-sm font-semibold">
            State
            <select
              value={stateName}
              onChange={(e) => {
                const s = e.target.value;
                setStateName(s);
                const first = DISTRICT_PRESETS.find((d) => d.state === s);
                if (first) setDistrict(first.district);
              }}
              className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2"
            >
              {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            District
            <select value={district} onChange={(e) => setDistrict(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
              {stateDistricts.map((d) => <option key={d.district} value={d.district}>{d.district}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Field size (acres)
            <input type="number" step="0.1" min="0.05" value={acres} onChange={(e) => setAcres(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
          </label>
          <label className="block text-sm font-semibold">
            Soil type
            <select value={soilType} onChange={(e) => setSoilType(e.target.value as SoilTypeKey)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
              <option value="clay">Clay (Black cotton)</option>
              <option value="clay_loam">Clay loam (Medium black)</option>
              <option value="loam">Loam</option>
              <option value="silt_loam">Silt loam</option>
              <option value="sandy_loam">Sandy loam</option>
              <option value="sand">Sandy soil</option>
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Water availability
            <select value={waterNeed} onChange={(e) => setWaterNeed(e.target.value as WaterNeed)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
              <option value="low">Low (Rainfed)</option>
              <option value="medium">Medium</option>
              <option value="high">High (Assured)</option>
            </select>
          </label>
        </div>
        <button
          type="button"
          onClick={saveFarmEdits}
          className="tap-target inline-flex items-center gap-2 rounded-xl bg-mm-primary px-4 py-2.5 text-sm font-bold text-white"
        >
          <Save className="h-4 w-4" aria-hidden />
          Save Farm Details
        </button>
        {savedNotice && <p className="text-sm font-semibold text-mm-primary">{savedNotice}</p>}
      </section>

      {/* Language */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <h2 className="font-bold text-mm-ink">Language</h2>
        <div className="flex flex-wrap gap-2">
          {LANGUAGE_OPTIONS.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => {
                i18n.changeLanguage(lang.code);
                localStorage.setItem('mm_lang', lang.code);
              }}
              className={`tap-target rounded-xl border px-3 py-2 text-sm font-semibold ${
                i18n.language === lang.code
                  ? 'border-mm-primary bg-mm-primary text-white'
                  : 'border-mm-border bg-mm-bg text-mm-ink'
              }`}
            >
              {lang.native}
            </button>
          ))}
        </div>
      </section>

      {/* Live Client-Side Modules */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <h2 className="flex items-center gap-2 font-bold text-mm-primary">
          <CheckCircle2 className="h-5 w-5" aria-hidden />
          Active In-Browser Modules
        </h2>
        <ul className="space-y-2 text-sm">
          {CLIENT_MODULES.map((m) => (
            <li key={m.name} className="rounded-lg border border-mm-border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{m.name}</span>
                <span className="rounded-full bg-mm-leaf-soft px-2 py-0.5 text-xs font-bold text-mm-primary">
                  working
                </span>
              </div>
              <p className="mt-1 text-xs text-mm-muted">{m.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Offline Sync Queue */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-mm-ink">Offline Synchronization</h2>
          <button
            type="button"
            onClick={runSync}
            disabled={syncing}
            className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-mm-primary px-4 py-2 text-sm font-semibold text-white"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden />
            {syncing ? 'Syncing…' : 'Sync Now'}
          </button>
        </div>
        <p className="text-xs text-mm-muted">
          Flushes pending IndexedDB events idempotently to <code>POST /api/v3/sync</code> with conflict detection.
        </p>
        {syncMsg && <p className="text-sm font-semibold text-mm-primary">{syncMsg}</p>}
      </section>

      {/* Honest Backend Provider Status */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <h2 className="flex items-center gap-2 font-bold text-mm-ink">
          <Server className="h-5 w-5 text-mm-primary" aria-hidden />
          Optional Backend API Providers
        </h2>
        {!apiConnected && (
          <p className="text-sm text-mm-muted">
            Running in standalone PWA mode (separate backend API server not deployed at this URL). Core features work live above; Gemini LLM, SMS OTP, Agmarknet mandi, OCR, Bhashini, and Pest ML need the backend API + server credentials.
          </p>
        )}
        <ul className="space-y-2 text-sm">
          {providers.map((p) => (
            <li key={p.name} className="rounded-lg border border-mm-border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{p.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                    p.status === 'configured'
                      ? 'bg-mm-leaf-soft text-mm-primary'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {p.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-mm-muted">{p.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* DPDP-aligned Data Export & Erasure */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <h2 className="font-bold text-mm-ink">Your Data (Export &amp; Erasure)</h2>
        <p className="text-sm text-mm-muted">
          Export a full copy of your saved farms, soil reports, tasks, ledger, and chats — or permanently erase everything stored on this device.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="tap-target inline-flex items-center gap-2 rounded-xl bg-mm-primary px-4 py-3 font-semibold text-white"
          >
            <Download className="h-4 w-4" aria-hidden />
            Export My Data (JSON)
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="tap-target inline-flex items-center gap-2 rounded-xl border-2 border-red-700 px-4 py-3 font-semibold text-red-700"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              Erase All Local Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleErase}
                className="tap-target rounded-xl bg-red-700 px-4 py-3 font-bold text-white"
              >
                Confirm Erase
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="tap-target rounded-xl border border-mm-border px-4 py-3 text-sm"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      <a
        href="tel:18001801551"
        className="tap-target flex items-center justify-center gap-2 rounded-xl border border-mm-border bg-mm-saffron-soft p-3 font-bold text-mm-saffron-dark"
      >
        <Phone className="h-5 w-5" aria-hidden />
        Kisan Call Centre (Toll-Free): 1800-180-1551
      </a>
    </div>
  );
}
