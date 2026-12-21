import { CalendarPlus, CheckSquare, Leaf, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ALL_CROPS,
  computeFertilizerPlan,
  generateCropCalendar,
  type SoilSampleInput,
} from '@mitti-mitra/agri-core';
import { db, type TaskRecord } from '../lib/db';

export function FertilizerPage() {
  const [searchParams] = useSearchParams();
  const initialCrop = searchParams.get('crop') ?? 'wheat';
  const [cropId, setCropId] = useState(
    ALL_CROPS.some((c) => c.id === initialCrop) ? initialCrop : 'wheat'
  );
  const [region, setRegion] = useState('Maharashtra');
  const [condition, setCondition] = useState<'irrigated' | 'rainfed' | 'general'>('irrigated');
  const [acres, setAcres] = useState(2);
  const [sowingDate, setSowingDate] = useState(new Date().toISOString().slice(0, 10));
  const [soilSample, setSoilSample] = useState<SoilSampleInput | undefined>();
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [customDate, setCustomDate] = useState(new Date().toISOString().slice(0, 10));

  const addCustomTask = async () => {
    const title = customTitle.trim();
    if (!title) return;
    await db.tasks.put({
      id: `custom_${Date.now()}`,
      title,
      dueDate: customDate,
      category: 'custom',
      done: false,
      source: 'Added by farmer',
    });
    setCustomTitle('');
    setNotice('Added custom task to your offline list.');
    await loadTasks();
  };

  const loadTasks = async () => {
    setTasks(await db.tasks.orderBy('dueDate').toArray());
  };

  useEffect(() => {
    (async () => {
      const fl = await db.fields.toCollection().first();
      if (fl) setAcres(fl.areaAcres);
      const sr = await db.soilReports.orderBy('createdAt').last();
      if (sr && sr.sourceKind !== 'estimate') setSoilSample(sr.sample);
      await loadTasks();
    })();
  }, []);

  const plan = computeFertilizerPlan({
    cropId,
    region,
    condition,
    acres,
    sowingDate,
    soilSample,
  });

  const crop = ALL_CROPS.find((c) => c.id === cropId) ?? ALL_CROPS[0];
  const calendar = generateCropCalendar(crop, sowingDate);

  const addCalendarToTasks = async () => {
    const newTasks: TaskRecord[] = calendar.map((m) => ({
      id: `cal_${crop.id}_${m.id}_${Date.now()}`,
      title: m.title,
      dueDate: m.date,
      category: m.category,
      done: false,
      note: m.note,
      source: 'Crop calendar (FAO-56 / University reference)',
    }));
    if (plan.available) {
      plan.schedule.forEach((s) => {
        newTasks.push({
          id: `fert_${crop.id}_${s.dayOffset}_${Date.now()}`,
          title: `${s.stage}: Urea ${s.ureaKgPerAcre} kg/ac, SSP ${s.sspKgPerAcre} kg/ac, MOP ${s.mopKgPerAcre} kg/ac`,
          dueDate: s.date,
          category: 'nutrition',
          done: false,
          note: s.weatherGate,
          source: plan.sourceName,
        });
      });
    }
    await db.tasks.bulkPut(newTasks);
    setNotice(`Added ${newTasks.length} dated tasks to your offline Task list.`);
    await loadTasks();
  };

  const toggleTask = async (tk: TaskRecord) => {
    await db.tasks.update(tk.id, { done: !tk.done });
    await loadTasks();
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-mm-primary">Fertilizer, Crop Calendar &amp; Tasks</h1>

      <section className="grid grid-cols-1 gap-3 rounded-2xl border border-mm-border bg-white p-4 shadow-sm sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Crop
          <select value={cropId} onChange={(e) => setCropId(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
            {ALL_CROPS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Region (State)
          <select value={region} onChange={(e) => setRegion(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
            <option value="Maharashtra">Maharashtra (MPKV / PDKV rules)</option>
            <option value="Other">Other state (shows honest unavailable notice)</option>
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Condition
          <select value={condition} onChange={(e) => setCondition(e.target.value as 'irrigated' | 'rainfed' | 'general')} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
            <option value="irrigated">Irrigated</option>
            <option value="rainfed">Rainfed</option>
            <option value="general">General</option>
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Sowing date
          <input type="date" value={sowingDate} onChange={(e) => setSowingDate(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
        </label>
        <label className="block text-sm font-semibold">
          Field size (acres)
          <input type="number" step="0.1" min="0.1" value={acres} onChange={(e) => setAcres(Number(e.target.value) || 1)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
        </label>
      </section>

      {/* Fertilizer Plan */}
      <section className="rounded-2xl border border-mm-border bg-white p-5 shadow-sm space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-mm-primary">
          <Leaf className="h-5 w-5" aria-hidden />
          Nutrient Plan
        </h2>
        {!plan.available ? (
          <div className="rounded-xl border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950">
            {plan.message}
          </div>
        ) : (
          <>
            <p className="text-sm text-mm-muted">{plan.adjustmentBasis.note}</p>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-mm-bg p-3">
                <div className="text-xs text-mm-muted">Urea / acre</div>
                <div className="text-xl font-bold">{plan.perAcreKg.urea} kg</div>
                <div className="text-xs text-mm-soil">Total: {plan.forFieldKg.urea} kg</div>
              </div>
              <div className="rounded-xl bg-mm-bg p-3">
                <div className="text-xs text-mm-muted">SSP / acre</div>
                <div className="text-xl font-bold">{plan.perAcreKg.ssp} kg</div>
                <div className="text-xs text-mm-soil">Total: {plan.forFieldKg.ssp} kg</div>
              </div>
              <div className="rounded-xl bg-mm-bg p-3">
                <div className="text-xs text-mm-muted">MOP / acre</div>
                <div className="text-xl font-bold">{plan.perAcreKg.mop} kg</div>
                <div className="text-xs text-mm-soil">Total: {plan.forFieldKg.mop} kg</div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-mm-primary">Organic options (always consider first)</h3>
              <ul className="mt-1 list-disc pl-5 text-sm space-y-1">
                {plan.organicOptions.map((o, i) => <li key={i}>{o}</li>)}
              </ul>
            </div>

            <div className="text-xs text-mm-muted">
              Cost/acre: <strong>Not available</strong> ({plan.costNote}) · Source:{' '}
              <a href={plan.sourceUrl} target="_blank" rel="noreferrer" className="underline text-mm-primary">{plan.sourceName}</a> · Status: {plan.reviewStatus}
            </div>
          </>
        )}
      </section>

      {/* Crop Calendar + Add to Tasks */}
      <section className="rounded-2xl border border-mm-border bg-white p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-mm-ink">Crop Calendar ({crop.name})</h2>
          <button
            type="button"
            onClick={addCalendarToTasks}
            className="tap-target inline-flex items-center gap-2 rounded-xl bg-mm-primary px-4 py-2 text-sm font-semibold text-white"
          >
            <CalendarPlus className="h-4 w-4" aria-hidden />
            Save all as dated Tasks
          </button>
        </div>
        {notice && <p className="text-sm font-semibold text-mm-primary">{notice}</p>}
        <ul className="space-y-2 text-sm">
          {calendar.map((m) => (
            <li key={m.id} className="rounded-lg border border-mm-border bg-mm-bg p-3">
              <div className="flex justify-between font-semibold">
                <span>{m.title}</span>
                <span className="text-mm-soil">{m.date}</span>
              </div>
              <p className="text-xs text-mm-muted">{m.note}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Quick Custom Task */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-2">
        <h2 className="font-bold text-mm-ink">Add a custom task / reminder</h2>
        <div className="flex flex-wrap gap-2">
          <input
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="e.g. Check drip lines in North plot"
            className="tap-target flex-1 min-w-[200px] rounded-lg border border-mm-border px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={customDate}
            onChange={(e) => setCustomDate(e.target.value)}
            className="tap-target rounded-lg border border-mm-border px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={addCustomTask}
            className="tap-target inline-flex items-center gap-1 rounded-xl bg-mm-primary px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add
          </button>
        </div>
      </section>

      {/* Saved Offline Tasks */}
      {tasks.length > 0 && (
        <section className="rounded-2xl border border-mm-border bg-white p-5 shadow-sm space-y-2">
          <h2 className="flex items-center gap-2 font-bold text-mm-ink">
            <CheckSquare className="h-5 w-5 text-mm-primary" aria-hidden />
            Your Saved Tasks ({tasks.length})
          </h2>
          {tasks.map((tk) => (
            <label key={tk.id} className="tap-target flex items-start gap-3 rounded-lg border border-mm-border p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={tk.done}
                onChange={() => toggleTask(tk)}
                className="mt-1 h-5 w-5 accent-mm-primary"
              />
              <span className={tk.done ? 'line-through text-mm-muted text-sm' : 'text-sm'}>
                <strong>{tk.dueDate}:</strong> {tk.title}
                {tk.note && <span className="block text-xs text-mm-muted">{tk.note}</span>}
              </span>
            </label>
          ))}
        </section>
      )}
    </div>
  );
}
