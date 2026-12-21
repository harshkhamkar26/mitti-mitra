import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { db } from './lib/db';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';

const SoilPage = lazy(() => import('./pages/SoilPage').then((m) => ({ default: m.SoilPage })));
const WeatherPage = lazy(() => import('./pages/WeatherPage').then((m) => ({ default: m.WeatherPage })));
const BaburaoPage = lazy(() => import('./pages/BaburaoPage').then((m) => ({ default: m.BaburaoPage })));
const CropsPage = lazy(() => import('./pages/CropsPage').then((m) => ({ default: m.CropsPage })));
const FertilizerPage = lazy(() => import('./pages/FertilizerPage').then((m) => ({ default: m.FertilizerPage })));
const LedgerPage = lazy(() => import('./pages/LedgerPage').then((m) => ({ default: m.LedgerPage })));
const PestTriagePage = lazy(() => import('./pages/PestTriagePage').then((m) => ({ default: m.PestTriagePage })));
const MarketSchemesPage = lazy(() => import('./pages/MarketSchemesPage').then((m) => ({ default: m.MarketSchemesPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const MorePage = lazy(() => import('./pages/MorePage').then((m) => ({ default: m.MorePage })));
const ConverterPage = lazy(() => import('./pages/ConverterPage').then((m) => ({ default: m.ConverterPage })));

function PageLoader() {
  return <div className="p-6 text-center text-sm text-mm-muted">Loading…</div>;
}

export function App() {
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);

  useEffect(() => {
    db.profile
      .get('current')
      .then((p) => {
        setOnboarded(Boolean(p?.onboardingComplete));
      })
      .finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mm-bg text-mm-primary font-semibold">
        Loading Mitti Mitra…
      </div>
    );
  }

  if (!onboarded) {
    return <OnboardingPage onComplete={() => setOnboarded(true)} />;
  }

  return (
    <BrowserRouter>
      <Layout>
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/soil" element={<SoilPage />} />
              <Route path="/weather" element={<WeatherPage />} />
              <Route path="/baburao" element={<BaburaoPage />} />
              <Route path="/crops" element={<CropsPage />} />
              <Route path="/fertilizer" element={<FertilizerPage />} />
              <Route path="/ledger" element={<LedgerPage />} />
              <Route path="/pest" element={<PestTriagePage />} />
              <Route path="/market" element={<MarketSchemesPage />} />
              <Route path="/converter" element={<ConverterPage />} />
              <Route path="/more" element={<MorePage />} />
              <Route path="/settings" element={<SettingsPage onReset={() => setOnboarded(false)} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
