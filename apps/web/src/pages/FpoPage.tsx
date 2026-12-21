import { ShieldCheck, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { db, type FpoMemberRecord } from '../lib/db';

export function FpoPage() {
  const [members, setMembers] = useState<FpoMemberRecord[]>([]);
  const [orgName, setOrgName] = useState('Sahyadri Local FPO (Workspace)');
  const [alias, setAlias] = useState('');
  const [cropName, setCropName] = useState('Wheat');
  const [qty, setQty] = useState('10');
  const [inputNeed, setInputNeed] = useState('50');
  const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => setMembers(await db.fpoMembers.toArray());
  useEffect(() => {
    load();
  }, []);

  const addMember = async () => {
    setMsg(null);
    if (!consent) {
      setMsg('Opt-in consent is required before adding crop estimates to FPO aggregates.');
      return;
    }
    await db.fpoMembers.put({
      id: `fpo_${Date.now()}`,
      orgName: orgName.trim() || 'Local FPO',
      memberAlias: alias.trim() || `Member ${members.length + 1}`,
      cropName,
      expectedHarvestQtl: Math.max(0, Number(qty) || 0),
      inputNeedKg: Math.max(0, Number(inputNeed) || 0),
      consentShared: true,
      joinedOn: new Date().toISOString().slice(0, 10),
    });
    setAlias('');
    setConsent(false);
    await load();
  };

  // Aggregate strictly from consented records — never exposes individual private finances!
  const cropTotals = new Map<string, { members: number; harvestQtl: number; inputKg: number }>();
  for (const m of members.filter((x) => x.consentShared)) {
    const prev = cropTotals.get(m.cropName) ?? { members: 0, harvestQtl: 0, inputKg: 0 };
    cropTotals.set(m.cropName, {
      members: prev.members + 1,
      harvestQtl: prev.harvestQtl + m.expectedHarvestQtl,
      inputKg: prev.inputKg + m.inputNeedKg,
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-mm-primary">
          <Users className="h-6 w-6" aria-hidden />
          FPO &amp; Community Workspace
        </h1>
        <p className="text-sm text-mm-muted">
          Privacy-isolated group crop aggregation &amp; collective input planning. Private farmer financial records are never shared.
        </p>
      </div>

      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <h2 className="font-bold text-mm-ink">Register Consented Member Estimate</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            FPO / Group name
            <input value={orgName} onChange={(e) => setOrgName(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
          </label>
          <label className="block text-sm font-semibold">
            Member alias (no phone needed)
            <input value={alias} onChange={(e) => setAlias(e.target.value)} placeholder="e.g. Plot Holder A" className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
          </label>
          <label className="block text-sm font-semibold">
            Crop
            <input value={cropName} onChange={(e) => setCropName(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm font-semibold">
              Exp. harvest (qtl)
              <input type="number" min="0" value={qty} onChange={(e) => setQty(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
            </label>
            <label className="block text-sm font-semibold">
              Input need (kg)
              <input type="number" min="0" value={inputNeed} onChange={(e) => setInputNeed(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
            </label>
          </div>
        </div>
        <label className="flex items-start gap-2 text-xs text-mm-ink cursor-pointer">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-mm-primary" />
          <span>I give explicit consent to include this crop quantity estimate in the FPO aggregate (no private phone, GPS, or financial ledger data is shared).</span>
        </label>
        {msg && <p className="text-xs font-semibold text-red-700">{msg}</p>}
        <button type="button" onClick={addMember} className="tap-target rounded-xl bg-mm-primary px-4 py-2.5 text-sm font-bold text-white">
          Add Consented Entry
        </button>
      </section>

      <section className="rounded-2xl border border-mm-leaf/50 bg-mm-leaf-soft/50 p-4 space-y-2">
        <h2 className="flex items-center gap-1.5 font-bold text-mm-primary">
          <ShieldCheck className="h-5 w-5" aria-hidden />
          Aggregated Production &amp; Group Input Totals
        </h2>
        {cropTotals.size === 0 ? (
          <p className="text-sm text-mm-muted">No consented member entries yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {Array.from(cropTotals.entries()).map(([crop, t]) => (
              <li key={crop} className="flex flex-wrap justify-between gap-2 rounded-lg bg-white p-3 border border-mm-border">
                <strong>{crop}</strong>
                <span>{t.members} member(s) · {t.harvestQtl} qtl harvest · {t.inputKg} kg group input</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
