import { Download, Phone, Server, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '../lib/api';
import { eraseAllLocalData, exportAllData } from '../lib/db';
import { LANGUAGE_OPTIONS } from '../lib/i18n';

interface ProviderStatusItem {
  name: string;
  status: string;
  detail: string;
}

export function SettingsPage({ onReset }: { onReset: () => void }) {
  const { i18n } = useTranslation();
  const [providers, setProviders] = useState<ProviderStatusItem[]>([]);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    apiFetch<{ providers: ProviderStatusItem[] }>('/api/status').then((res) => {
      if (res.ok) setProviders(res.data.providers);
      else setStatusError('Backend API server is not running/reachable right now (offline mode active).');
    });
  }, []);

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

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-mm-primary">Settings, Privacy &amp; System Status</h1>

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

      {/* Honest Provider Status */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <h2 className="flex items-center gap-2 font-bold text-mm-ink">
          <Server className="h-5 w-5 text-mm-primary" aria-hidden />
          External Provider Status
        </h2>
        {statusError && <p className="text-sm text-mm-muted">{statusError}</p>}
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
