import { AlertTriangle, CheckCircle2, HelpCircle, TrendingUp } from 'lucide-react';
import type { SoilRatingItem } from '@mitti-mitra/agri-core';

const PROVENANCE_LABEL: Record<SoilRatingItem['provenance'], string> = {
  measured: 'Measured',
  extracted_unverified: 'Extracted (unverified)',
  estimated: 'Estimated',
  not_available: 'Not available',
};

export function NutrientBar({ item }: { item: SoilRatingItem }) {
  const isLow = item.status === 'low';
  const isMedium = item.status === 'medium';
  const isHigh = item.status === 'high';

  const barPct = isLow ? 30 : isMedium ? 65 : isHigh ? 95 : 0;
  const colorClass = isLow
    ? 'bg-amber-600'
    : isMedium
      ? 'bg-mm-primary'
      : isHigh
        ? 'bg-mm-water-dark'
        : 'bg-stone-300';

  const Icon = isLow ? AlertTriangle : isMedium ? CheckCircle2 : isHigh ? TrendingUp : HelpCircle;

  return (
    <div className="rounded-xl border border-mm-border bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-mm-ink">
          <Icon
            className={`h-5 w-5 shrink-0 ${
              isLow
                ? 'text-amber-700'
                : isMedium
                  ? 'text-mm-primary'
                  : isHigh
                    ? 'text-mm-water-dark'
                    : 'text-stone-500'
            }`}
            aria-hidden
          />
          <span>{item.label}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="font-bold text-mm-ink">
            {item.value !== null ? `${item.value} ${item.unit}` : '—'}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isLow
                ? 'bg-amber-100 text-amber-900'
                : isMedium
                  ? 'bg-mm-leaf-soft text-mm-primary'
                  : isHigh
                    ? 'bg-mm-water-soft text-mm-water-dark'
                    : 'bg-stone-100 text-stone-700'
            }`}
          >
            {item.bandLabel}
          </span>
        </div>
      </div>

      {/* Accessible SVG traffic-light bar */}
      <svg
        role="img"
        aria-label={`${item.label}: ${item.bandLabel}`}
        viewBox="0 0 100 8"
        className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-stone-200"
      >
        <rect
          x="0"
          y="0"
          width={barPct}
          height="8"
          rx="4"
          className={colorClass}
          fill="currentColor"
        />
      </svg>

      <div className="mt-1.5 flex items-center justify-between text-xs text-mm-muted">
        <span>Tag: {PROVENANCE_LABEL[item.provenance]}</span>
        <a
          href={item.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-mm-primary"
        >
          Source
        </a>
      </div>
    </div>
  );
}
