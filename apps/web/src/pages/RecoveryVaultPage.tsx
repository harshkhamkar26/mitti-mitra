import { FileText, LifeBuoy, Package, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { db, type DocumentVaultRecord, type IncidentRecord, type InventoryItemRecord } from '../lib/db';

export function RecoveryVaultPage() {
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryItemRecord[]>([]);
  const [docs, setDocs] = useState<DocumentVaultRecord[]>([]);

  // Incident form
  const [incType, setIncType] = useState<IncidentRecord['incidentType']>('flood');
  const [incDesc, setIncDesc] = useState('');
  const [incPhotos, setIncPhotos] = useState<string[]>([]);

  // Inventory form
  const [invName, setInvName] = useState('');
  const [invQty, setInvQty] = useState('50');
  const [invUnit, setInvUnit] = useState('kg');

  // Vault doc form
  const [docTitle, setDocTitle] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);

  const load = async () => {
    setIncidents(await db.incidents.orderBy('occurredOn').reverse().toArray());
    setInventory(await db.inventory.toArray());
    setDocs(await db.documents.orderBy('addedOn').reverse().toArray());
  };

  useEffect(() => {
    load();
  }, []);

  const saveIncident = async () => {
    if (!incDesc.trim()) return;
    const weather = await db.weatherCache.toCollection().first();
    await db.incidents.put({
      id: `inc_${Date.now()}`,
      incidentType: incType,
      occurredOn: new Date().toISOString().slice(0, 10),
      description: incDesc.trim(),
      photoNames: incPhotos,
      weatherContext: weather?.current ? `Open-Meteo cached: ${weather.current.tempC}°C, rain ${weather.daily[0]?.precipMm ?? 0} mm (${weather.fetchedAt})` : 'No weather cached at report time',
      followUpStatus: 'draft',
      createdAt: new Date().toISOString(),
    });
    setIncDesc('');
    setIncPhotos([]);
    await load();
  };

  const addStock = async () => {
    if (!invName.trim()) return;
    await db.inventory.put({
      id: `inv_${Date.now()}`,
      itemType: 'seed',
      name: invName.trim(),
      quantity: Math.max(0, Number(invQty) || 0),
      unit: invUnit,
      updatedAt: new Date().toISOString(),
    });
    setInvName('');
    await load();
  };

  const saveDocMeta = async () => {
    if (!docTitle.trim() && !docFile) return;
    await db.documents.put({
      id: `doc_${Date.now()}`,
      docType: 'other',
      title: docTitle.trim() || docFile?.name || 'Document',
      fileName: docFile?.name ?? 'record.pdf',
      mimeType: docFile?.type ?? 'unknown',
      sizeBytes: docFile?.size ?? 0,
      addedOn: new Date().toISOString().slice(0, 10),
    });
    setDocTitle('');
    setDocFile(null);
    await load();
  };

  return (
    <div className="space-y-5">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-mm-primary">
        <LifeBuoy className="h-6 w-6" aria-hidden />
        Farm Recovery, Stock &amp; Vault
      </h1>

      {/* Farm Recovery Mode */}
      <section className="rounded-2xl border border-amber-400 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-amber-950">Farm Recovery Mode (Crop Loss / Flood / Drought)</h2>
          <button type="button" onClick={() => window.print()} className="no-print tap-target inline-flex items-center gap-1 rounded-lg border border-mm-border px-3 py-1.5 text-xs font-semibold">
            <Printer className="h-3.5 w-3.5" aria-hidden />
            Print Report
          </button>
        </div>
        <p className="text-xs text-mm-muted">
          Recording an incident helps prepare documentation for <a href="https://pmfby.gov.in" target="_blank" rel="noreferrer" className="underline text-mm-primary">PMFBY</a> or local agriculture officers. It does <strong>not</strong> constitute insurance claim approval.
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select value={incType} onChange={(e) => setIncType(e.target.value as IncidentRecord['incidentType'])} className="tap-target rounded-lg border border-mm-border bg-white px-3 py-2 text-sm">
            <option value="flood">Flood / Waterlogging</option>
            <option value="drought">Drought / Dry spell</option>
            <option value="hailstorm">Hailstorm</option>
            <option value="pest_outbreak">Pest outbreak</option>
            <option value="other">Other</option>
          </select>
          <input value={incDesc} onChange={(e) => setIncDesc(e.target.value)} placeholder="Describe affected crop & damage" className="tap-target sm:col-span-2 rounded-lg border border-mm-border px-3 py-2 text-sm" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="file" accept="image/*" multiple onChange={(e) => setIncPhotos(Array.from(e.target.files ?? []).map((f) => f.name))} className="text-xs" />
          <button type="button" onClick={saveIncident} className="tap-target rounded-xl bg-mm-saffron-dark px-4 py-2 text-sm font-bold text-white">
            Record Incident
          </button>
        </div>
        {incidents.map((i) => (
          <div key={i.id} className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs space-y-1">
            <strong>{i.occurredOn} · {i.incidentType}</strong>
            <p>{i.description}</p>
            <p className="text-mm-muted">{i.weatherContext}</p>
          </div>
        ))}
      </section>

      {/* Input Inventory */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <h2 className="flex items-center gap-1.5 font-bold text-mm-ink">
          <Package className="h-5 w-5 text-mm-primary" aria-hidden />
          Input Stock Inventory
        </h2>
        <div className="flex flex-wrap gap-2">
          <input value={invName} onChange={(e) => setInvName(e.target.value)} placeholder="Seed / fertilizer / stock item" className="tap-target flex-1 min-w-[160px] rounded-lg border border-mm-border px-3 py-2 text-sm" />
          <input type="number" min="0" value={invQty} onChange={(e) => setInvQty(e.target.value)} className="tap-target w-20 rounded-lg border border-mm-border px-2 py-2 text-sm" />
          <select value={invUnit} onChange={(e) => setInvUnit(e.target.value)} className="tap-target rounded-lg border border-mm-border bg-white px-2 py-2 text-sm">
            <option value="kg">kg</option>
            <option value="bags">bags</option>
            <option value="L">L</option>
          </select>
          <button type="button" onClick={addStock} className="tap-target rounded-xl bg-mm-primary px-4 py-2 text-sm font-semibold text-white">Add</button>
        </div>
        {inventory.map((it) => (
          <div key={it.id} className="flex justify-between text-sm rounded-lg bg-mm-bg px-3 py-2">
            <span>{it.name}</span>
            <strong>{it.quantity} {it.unit}</strong>
          </div>
        ))}
      </section>

      {/* Document Vault (metadata on-device) */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <h2 className="flex items-center gap-1.5 font-bold text-mm-ink">
          <FileText className="h-5 w-5 text-mm-primary" aria-hidden />
          Document Vault (On-device index)
        </h2>
        <div className="flex flex-wrap gap-2 items-center">
          <input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="Title (e.g. 2026 Soil Card)" className="tap-target flex-1 min-w-[160px] rounded-lg border border-mm-border px-3 py-2 text-sm" />
          <input type="file" onChange={(e) => setDocFile(e.target.files?.[0] ?? null)} className="text-xs" />
          <button type="button" onClick={saveDocMeta} className="tap-target rounded-xl bg-mm-primary px-4 py-2 text-sm font-semibold text-white">Save</button>
        </div>
        {docs.map((d) => (
          <div key={d.id} className="flex justify-between text-xs rounded-lg bg-mm-bg px-3 py-2">
            <span><strong>{d.title}</strong> ({d.fileName})</span>
            <span className="text-mm-muted">{d.addedOn}</span>
          </div>
        ))}
      </section>
    </div>
  );
}
