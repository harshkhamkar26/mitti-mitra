import { ExternalLink, Phone } from 'lucide-react';
import kvkData from '../../../../reference-data/kvk-directory.json';

export function ExpertsPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-mm-primary">Agricultural Expert &amp; KVK Support</h1>
        <p className="text-sm text-mm-muted">{kvkData.note}</p>
      </div>

      <a
        href="tel:18001801551"
        className="tap-target flex items-center justify-center gap-2 rounded-2xl bg-mm-primary px-5 py-4 text-lg font-bold text-white shadow-sm"
      >
        <Phone className="h-5 w-5" aria-hidden />
        Call Kisan Call Centre: 1800-180-1551
      </a>

      <div className="space-y-3">
        {kvkData.entries.map((e) => (
          <article key={e.id} className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-mm-ink">{e.name}</h2>
              <span className="rounded-full bg-mm-leaf-soft px-2.5 py-0.5 text-xs font-semibold text-mm-primary uppercase">
                {e.state}
              </span>
            </div>
            <p className="text-sm">{e.services}</p>
            <p className="text-xs text-mm-muted">{e.contact}</p>
            <a
              href={e.url}
              target="_blank"
              rel="noreferrer"
              className="tap-target inline-flex items-center gap-1 text-sm font-semibold text-mm-primary underline"
            >
              Visit Official Portal <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
