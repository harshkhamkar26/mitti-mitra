import {
  BarChart3,
  Bug,
  CalendarCheck,
  ChevronRight,
  ClipboardCheck,
  CloudLightning,
  IndianRupee,
  Layers,
  Leaf,
  LifeBuoy,
  Phone,
  QrCode,
  Ruler,
  Satellite,
  Settings,
  Store,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const GROUPS = [
  {
    heading: 'Farm Intelligence',
    items: [
      { to: '/digital-twin', icon: Layers, title: 'Farm Digital Twin', desc: 'Multi-plot records, offline GeoJSON map, activity history & 2-plot demo' },
      { to: '/planner', icon: ClipboardCheck, title: 'AI Farm Action Planner', desc: 'Evidence-backed daily actions, policy checks & explicit abstentions' },
      { to: '/recovery', icon: LifeBuoy, title: 'Farm Recovery, Stock & Vault', desc: 'Crop-loss incidents, input stock inventory & document metadata' },
    ],
  },
  {
    heading: 'Environmental Intelligence',
    items: [
      { to: '/risk', icon: CloudLightning, title: 'Climate Risk Dashboard', desc: 'Dry spells, heat/cold/rain alerts, WINDS & Krishi DSS links' },
      { to: '/satellite', icon: Satellite, title: 'Satellite Crop Intelligence', desc: 'Sentinel-2 / GEE interface & honest NDVI/NDWI limitations' },
    ],
  },
  {
    heading: 'Agronomic Intelligence',
    items: [
      { to: '/crops', icon: Leaf, title: 'Crop Recommendation', desc: 'Rule-based suitability with factor breakdown & confidence' },
      { to: '/fertilizer', icon: CalendarCheck, title: 'Fertilizer, Calendar & Tasks', desc: 'MPKV/PDKV rules, organic options & dated offline tasks' },
      { to: '/pest', icon: Bug, title: 'Crop Health & Pest Triage', desc: '3-photo previews, symptom checklist & KVK export' },
    ],
  },
  {
    heading: 'Financial & Market Intelligence',
    items: [
      { to: '/finance', icon: IndianRupee, title: 'Farm Financial Intelligence', desc: 'Actual vs estimated revenue, cost/qtl, RoRE & category breakdown' },
      { to: '/ledger', icon: IndianRupee, title: 'Expense & Income Ledger', desc: 'Voice parser, confirmation step, MSP break-even & CSV export' },
      { to: '/market', icon: Store, title: 'Mandi, Offers & Schemes', desc: 'Buyer net realization vs MSP, PIB table & scheme assistant' },
      { to: '/converter', icon: Ruler, title: 'Land Unit Converter', desc: 'Acre, Guntha, Hectare & state-specific Bigha reference' },
    ],
  },
  {
    heading: 'Community, Traceability & Support',
    items: [
      { to: '/fpo', icon: Users, title: 'FPO & Community Workspace', desc: 'Consent-based aggregated harvest & group input totals' },
      { to: '/traceability', icon: QrCode, title: 'Agricultural Traceability', desc: 'Produce lots with PII-stripped public provenance views' },
      { to: '/experts', icon: Phone, title: 'Experts & KVK Directory', desc: 'Kisan Call Centre 1800-180-1551, MPKV, PDKV & official portals' },
      { to: '/impact', icon: BarChart3, title: 'Impact & Activity Metrics', desc: 'Strict on-device real activity counts & eval status' },
      { to: '/settings', icon: Settings, title: 'Settings, Privacy & Status', desc: 'Edit farm, language, data export/erase & provider status' },
    ],
  },
];

export function MorePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-mm-primary">Mitti Mitra v3 — Operating System</h1>
        <p className="text-sm text-mm-muted">Your Farm. Your Data. Your Decisions.</p>
      </div>

      {GROUPS.map((group) => (
        <section key={group.heading} className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-mm-soil">{group.heading}</h2>
          <div className="space-y-2">
            {group.items.map(({ to, icon: Icon, title, desc }) => (
              <Link
                key={to}
                to={to}
                className="tap-target flex items-center gap-3 rounded-2xl border border-mm-border bg-white p-3.5 shadow-sm hover:bg-mm-leaf-soft/40"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mm-leaf-soft text-mm-primary">
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-mm-ink text-sm">{title}</div>
                  <div className="text-xs text-mm-muted">{desc}</div>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-mm-muted" aria-hidden />
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
