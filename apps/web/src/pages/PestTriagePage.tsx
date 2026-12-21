import { AlertTriangle, Camera, Download, Phone } from 'lucide-react';
import { useState } from 'react';
import { apiFetch } from '../lib/api';

const SYMPTOMS = [
  'Yellowing leaves (lower leaves first)',
  'Holes or chewing marks on leaves',
  'White/powdery coating on leaves',
  'Curled or crinkled young leaves',
  'Wilting plant even with moist soil',
  'Brown/black spots on leaves or pods',
  'Insects visible under leaf surface',
];

export function PestTriagePage() {
  const [photos, setPhotos] = useState<Array<{ label: string; name: string; preview?: string }>>([
    { label: '1. Close-up of affected leaf', name: '' },
    { label: '2. Whole plant view', name: '' },
    { label: '3. Field overview', name: '' },
  ]);
  const [checked, setChecked] = useState<string[]>([]);
  const [cropNote, setCropNote] = useState('');
  const [apiStatusMsg, setApiStatusMsg] = useState<string | null>(null);

  const checkInference = async () => {
    const count = photos.filter((p) => p.name).length;
    const res = await apiFetch<{ status: string; message: string }>('/api/pest/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageCount: count, notes: cropNote }),
    });
    if (res.ok) {
      setApiStatusMsg(res.data.message);
    } else {
      setApiStatusMsg(
        'Photo analysis is not available right now. Use the symptom checklist below and share your notes with your KVK or Kisan Call Centre (1800-180-1551).'
      );
    }
  };

  const toggleSymptom = (s: string) => {
    setChecked((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const exportBundle = () => {
    const content = [
      'MITTI MITRA — KVK / EXPERT ESCALATION NOTES',
      `Date: ${new Date().toISOString()}`,
      `Crop / notes: ${cropNote || 'Not specified'}`,
      `Photos captured: ${photos.filter((p) => p.name).map((p) => `${p.label} (${p.name})`).join(', ') || 'None'}`,
      `Observed symptoms: ${checked.length ? checked.join('; ') : 'None selected'}`,
      '',
      'Kisan Call Centre (toll-free): 1800-180-1551',
      'Reminder: Never apply chemical pesticides without verifying CIB&RC registration for your crop and reading the label.',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kvk-pest-report-notes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-mm-primary">Pest &amp; Disease Triage</h1>
        <p className="text-sm text-mm-muted">
          Honest status: no fake image detections are ever shown. Model limitations are documented in docs/ml-limitations.md.
        </p>
      </div>

      <section className="rounded-2xl border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950 flex items-start gap-2">
        <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-700" aria-hidden />
        <div>
          <strong>Safety rule:</strong> Cultural and biological controls come first. Only use chemicals registered with <strong>CIB&amp;RC</strong> for your specific crop and pest. Always read the label, wear protective gear, and observe the waiting period.
        </div>
      </section>

      {/* 3-photo capture */}
      <section className="space-y-3 rounded-2xl border border-mm-border bg-white p-4 shadow-sm">
        <h2 className="font-bold text-mm-ink">Take 3 clear photos (good daylight, steady hand)</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {photos.map((slot, idx) => (
            <label
              key={slot.label}
              className="tap-target flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-mm-border bg-mm-bg p-4 text-center text-sm"
            >
              {slot.preview ? (
                <img src={slot.preview} alt={slot.label} className="h-24 w-full rounded-lg object-cover" />
              ) : (
                <Camera className="h-6 w-6 text-mm-primary" aria-hidden />
              )}
              <span className="font-semibold">{slot.label}</span>
              <span className="text-xs text-mm-muted">{slot.name || 'Tap to add'}</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const preview = URL.createObjectURL(file);
                    setPhotos((prev) =>
                      prev.map((p, i) => (i === idx ? { ...p, name: file.name, preview } : p))
                    );
                  }
                }}
              />
            </label>
          ))}
        </div>
        <button
          type="button"
          onClick={checkInference}
          className="tap-target w-full rounded-xl bg-mm-primary px-4 py-3 font-bold text-white"
        >
          Check Photo Analysis Availability
        </button>
        {apiStatusMsg && (
          <div className="rounded-xl border border-mm-saffron bg-mm-saffron-soft p-3 text-sm text-mm-ink">
            {apiStatusMsg}
          </div>
        )}
      </section>

      {/* Symptom Checklist */}
      <section className="space-y-3 rounded-2xl border border-mm-border bg-white p-4 shadow-sm">
        <h2 className="font-bold text-mm-ink">Symptom checklist (fallback)</h2>
        <input
          value={cropNote}
          onChange={(e) => setCropNote(e.target.value)}
          placeholder="Crop name & age (e.g. Soybean, 40 days)"
          className="tap-target w-full rounded-lg border border-mm-border px-3 py-2 text-sm"
        />
        <div className="space-y-2">
          {SYMPTOMS.map((s) => (
            <label key={s} className="tap-target flex items-center gap-3 rounded-lg border border-mm-border px-3 py-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={checked.includes(s)}
                onChange={() => toggleSymptom(s)}
                className="h-5 w-5 accent-mm-primary"
              />
              <span>{s}</span>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            onClick={exportBundle}
            className="tap-target inline-flex items-center gap-2 rounded-xl bg-mm-saffron-dark px-4 py-3 font-bold text-white"
          >
            <Download className="h-4 w-4" aria-hidden />
            Export Notes for KVK / Expert
          </button>
          <a
            href="tel:18001801551"
            className="tap-target inline-flex items-center gap-2 rounded-xl border-2 border-mm-primary px-4 py-3 font-bold text-mm-primary"
          >
            <Phone className="h-4 w-4" aria-hidden />
            Call 1800-180-1551
          </a>
        </div>
      </section>
    </div>
  );
}
