import { CloudOff, CloudSun, Home, MessageCircle, MoreHorizontal, Sprout, Wifi } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useNavigate } from 'react-router-dom';
import { db } from '../lib/db';

export function Layout({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [online, setOnline] = useState(navigator.onLine);
  const [queueCount, setQueueCount] = useState(0);

  useEffect(() => {
    const onUp = () => setOnline(true);
    const onDown = () => setOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    db.syncQueue.where('status').equals('waiting_to_send').count().then(setQueueCount).catch(() => {});
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  const navItems = [
    { to: '/', icon: Home, label: t('nav.home') },
    { to: '/soil', icon: Sprout, label: t('nav.soil') },
    { to: '/weather', icon: CloudSun, label: t('nav.weather') },
    { to: '/baburao', icon: MessageCircle, label: t('nav.baburao') },
    { to: '/more', icon: MoreHorizontal, label: t('nav.more') },
  ];

  const cycleLang = () => {
    const order = ['mr', 'hi', 'en'];
    const next = order[(order.indexOf(i18n.language) + 1) % order.length];
    i18n.changeLanguage(next);
    localStorage.setItem('mm_lang', next);
  };

  const langBadge = i18n.language === 'mr' ? 'मराठी' : i18n.language === 'hi' ? 'हिंदी' : 'EN';

  return (
    <div className="min-h-screen bg-mm-bg text-mm-ink flex flex-col">
      {/* Persistent Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-mm-border bg-white/95 px-4 py-2 shadow-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-left"
          >
            <img
              src="/assets/mitti-mitra-logo.webp"
              alt={t('appName')}
              width={40}
              height={40}
              className="h-10 w-10 object-contain"
            />
            <div className="leading-tight">
              <div className="text-base font-bold text-mm-primary">{t('appName')}</div>
              <div className="text-xs text-mm-soil">{t('tagline')}</div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <span
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                online
                  ? 'bg-mm-leaf-soft text-mm-primary'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {online ? <Wifi className="h-3.5 w-3.5" aria-hidden /> : <CloudOff className="h-3.5 w-3.5" aria-hidden />}
              <span className="hidden sm:inline">{online ? t('online') : t('offline')}</span>
              {!online && <span className="sm:hidden">Offline</span>}
            </span>
            {queueCount > 0 && (
              <span className="rounded-full bg-mm-saffron-soft px-2 py-1 text-xs font-semibold text-mm-saffron-dark">
                {queueCount} {t('waitingToSend')}
              </span>
            )}
            <button
              type="button"
              onClick={cycleLang}
              className="tap-target rounded-lg border border-mm-border bg-white px-3 py-1.5 text-sm font-semibold text-mm-primary hover:bg-mm-leaf-soft"
              aria-label="Switch language"
            >
              {langBadge}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-28 pt-5">{children}</main>

      {/* Bottom Navigation (Icon + Label always, >=48px targets) */}
      <nav
        aria-label="Main navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-mm-border bg-white shadow-[0_-2px_10px_rgba(38,28,21,0.08)]"
      >
        <div className="mx-auto grid max-w-4xl grid-cols-5">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `tap-target flex flex-col items-center justify-center gap-0.5 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'border-t-2 border-mm-primary bg-mm-leaf-soft/50 text-mm-primary'
                    : 'text-mm-muted hover:text-mm-primary'
                }`
              }
            >
              <Icon className="h-5 w-5" aria-hidden />
              <span className="truncate max-w-full px-1">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
