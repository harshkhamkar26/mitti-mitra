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
const DigitalTwinPage = lazy(() => import('./pages/DigitalTwinPage').then((m) => ({ default: m.DigitalTwinPage })));
const ActionPlannerPage = lazy(() => import('./pages/ActionPlannerPage').then((m) => ({ default: m.ActionPlannerPage })));
const SatellitePage = lazy(() => import('./pages/SatellitePage').then((m) => ({ default: m.SatellitePage })));
const ClimateRiskPage = lazy(() => import('./pages/ClimateRiskPage').then((m) => ({ default: m.ClimateRiskPage })));
const FinancePage = lazy(() => import('./pages/FinancePage').then((m) => ({ default: m.FinancePage })));
const FpoPage = lazy(() => import('./pages/FpoPage').then((m) => ({ default: m.FpoPage })));
const TraceabilityPage = lazy(() => import('./pages/TraceabilityPage').then((m) => ({ default: m.TraceabilityPage })));
const PublicLotPage = lazy(() => import('./pages/PublicLotPage').then((m) => ({ default: m.PublicLotPage })));
const RecoveryVaultPage = lazy(() => import('./pages/RecoveryVaultPage').then((m) => ({ default: m.RecoveryVaultPage })));
const ExpertsPage = lazy(() => import('./pages/ExpertsPage').then((m) => ({ default: m.ExpertsPage })));
const ImpactPage = lazy(() => import('./pages/ImpactPage').then((m) => ({ default: m.ImpactPage })));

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
              <Route path="/digital-twin" element={<DigitalTwinPage />} />
              <Route path="/planner" element={<ActionPlannerPage />} />
              <Route path="/satellite" element={<SatellitePage />} />
              <Route path="/risk" element={<ClimateRiskPage />} />
              <Route path="/finance" element={<FinancePage />} />
              <Route path="/fpo" element={<FpoPage />} />
              <Route path="/traceability" element={<TraceabilityPage />} />
              <Route path="/lot/:lotCode" element={<PublicLotPage />} />
              <Route path="/recovery" element={<RecoveryVaultPage />} />
              <Route path="/experts" element={<ExpertsPage />} />
              <Route path="/impact" element={<ImpactPage />} />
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
