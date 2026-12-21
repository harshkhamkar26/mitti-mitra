import { Bug, CalendarCheck, ChevronRight, Leaf, IndianRupee, Ruler, Settings, Store } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export function MorePage() {
  const { t } = useTranslation();
  const items = [
    { to: '/crops', icon: Leaf, title: t('more.crops'), desc: t('more.cropsDesc') },
    { to: '/fertilizer', icon: CalendarCheck, title: t('more.fertilizer'), desc: t('more.fertilizerDesc') },
    { to: '/ledger', icon: IndianRupee, title: t('more.ledger'), desc: t('more.ledgerDesc') },
    { to: '/pest', icon: Bug, title: t('more.pest'), desc: t('more.pestDesc') },
    { to: '/market', icon: Store, title: t('more.market'), desc: t('more.marketDesc') },
    { to: '/converter', icon: Ruler, title: 'Land Unit Converter', desc: 'Acre, Guntha, Hectare & state-specific Bigha with cited sources' },
    { to: '/settings', icon: Settings, title: t('more.settings'), desc: t('more.settingsDesc') },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-mm-primary">{t('more.title')}</h1>
      <div className="space-y-2">
        {items.map(({ to, icon: Icon, title, desc }) => (
          <Link
            key={to}
            to={to}
            className="tap-target flex items-center gap-3 rounded-2xl border border-mm-border bg-white p-4 shadow-sm hover:bg-mm-leaf-soft/40"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-mm-leaf-soft text-mm-primary">
              <Icon className="h-6 w-6" aria-hidden />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-mm-ink">{title}</div>
              <div className="text-xs text-mm-muted">{desc}</div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-mm-muted" aria-hidden />
          </Link>
        ))}
      </div>
    </div>
  );
}
