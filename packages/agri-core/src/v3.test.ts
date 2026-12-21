import { describe, expect, it } from 'vitest';
import {
  assessClimateRisks,
  buildActionPlan,
  buildPublicTraceabilityView,
  computeFinancialBreakdown,
  computeNetRealization,
  detectSyncConflict,
  generateLotCode,
  nextRetryDelayMs,
  parseVoiceTransaction,
} from './index.js';

describe('agri-core v3: Baburao voice intelligence 2.0', () => {
  it('parses the exact Marathi example with word-number, unit, activity, and Devanagari rupees', () => {
    const draft = parseVoiceTransaction(
      'आज मी दोन गुंठे शेतामध्ये खत टाकलं आणि त्यासाठी ८५० रुपये खर्च झाले.'
    );
    expect(draft.intent).toBe('transaction');
    expect(draft.type).toBe('expense');
    expect(draft.category).toBe('fertilizer');
    expect(draft.amountInr).toBe(850);
    expect(draft.areaValue).toBe(2);
    expect(draft.areaUnit).toBe('guntha');
    expect(draft.needsConfirmation).toBe(true);
    expect(draft.confidence).toBe('high');
  });

  it('marks diary entry without amount as requiring confirmation and no invented rupees', () => {
    const draft = parseVoiceTransaction('Today I sprayed neem oil on cotton');
    expect(draft.intent).toBe('diary');
    expect(draft.amountInr).toBeNull();
    expect(draft.category).toBe('pesticide');
    expect(draft.needsConfirmation).toBe(true);
  });
});

describe('agri-core v3: hyperlocal climate risk engine', () => {
  it('detects consecutive dry days, heavy rain, heat, wind, and harvest risk', () => {
    const risk = assessClimateRisks([
      { date: '2026-12-21', tempMaxC: 41, tempMinC: 18, precipMm: 0, precipProbPct: 5, et0Mm: 5, windMaxKmh: 20 },
      { date: '2026-12-22', tempMaxC: 35, tempMinC: 16, precipMm: 0, precipProbPct: 5, et0Mm: 4.5, windMaxKmh: 10 },
      { date: '2026-12-23', tempMaxC: 34, tempMinC: 15, precipMm: 0, precipProbPct: 10, et0Mm: 4.5, windMaxKmh: 8 },
      { date: '2026-12-24', tempMaxC: 33, tempMinC: 14, precipMm: 0, precipProbPct: 10, et0Mm: 4.2, windMaxKmh: 8 },
      { date: '2026-12-25', tempMaxC: 32, tempMinC: 14, precipMm: 0, precipProbPct: 10, et0Mm: 4.0, windMaxKmh: 8 },
    ]);
    expect(risk.consecutiveDryDays).toBe(5);
    expect(risk.origin).toBe('forecast');
    expect(risk.risks.some((r) => r.category === 'dry_spell')).toBe(true);
    expect(risk.risks.some((r) => r.category === 'heat_stress')).toBe(true);
    expect(risk.risks.some((r) => r.category === 'wind_spray')).toBe(true);
    expect(risk.missingData.length).toBeGreaterThan(0);
  });
});

describe('agri-core v3: farm financial intelligence & net realization', () => {
  it('separates actual from estimated revenue and computes cost/qtl & RoRE', () => {
    const f = computeFinancialBreakdown(
      [
        { type: 'expense', category: 'seed', amountInr: 4000 },
        { type: 'expense', category: 'fertilizer', amountInr: 6000 },
        { type: 'income', category: 'sale', amountInr: 18000, isEstimated: false },
        { type: 'income', category: 'sale', amountInr: 5000, isEstimated: true, paymentStatus: 'pending' },
      ],
      { acres: 2, harvestQuantityQtl: 10 }
    );
    expect(f.totalExpenseInr).toBe(10000);
    expect(f.actualRevenueInr).toBe(18000);
    expect(f.estimatedRevenueInr).toBe(5000);
    expect(f.pendingPaymentsInr).toBe(5000);
    expect(f.netActualInr).toBe(8000);
    expect(f.costPerQuintalInr).toBe(1000);
    expect(f.returnOnExpensePct).toBe(80);
  });

  it('computes net buyer realization after transport & handling vs MSP', () => {
    const n = computeNetRealization({
      offeredPricePerQtl: 2700,
      quantityQtl: 10,
      transportCostInr: 1500,
      handlingCostInr: 500,
      mspPerQtl: 2610,
    });
    expect(n.grossInr).toBe(27000);
    expect(n.deductionsInr).toBe(2000);
    expect(n.netTotalInr).toBe(25000);
    expect(n.effectivePricePerQtlInr).toBe(2500);
    expect(n.vsMspPerQtlInr).toBe(-110);
  });
});

describe('agri-core v3: adaptive action planner & abstention', () => {
  it('separates recommendations, alerts, reminders, and user tasks with explicit abstentions', () => {
    const plan = buildActionPlan({
      farmId: 'f1',
      plots: [
        { id: 'p1', name: 'North Plot', soilType: 'clay_loam', currentCropId: 'wheat', sowingDate: '2026-11-15', hasSoilTest: false },
        { id: 'p2', name: 'South Plot', soilType: 'loam', currentCropId: null, hasSoilTest: true },
      ],
      weatherForecast: [
        { date: '2026-12-21', tempMaxC: 29, tempMinC: 14, precipMm: 0, precipProbPct: 10, et0Mm: 4.1, windMaxKmh: 9 },
      ],
      hasSatelliteObservation: false,
      userTasks: [{ id: 't1', title: 'Check fence', dueDate: '2026-12-22', done: false }],
      hasLedgerEntries: false,
    });

    expect(plan.actions.some((a) => a.kind === 'agronomic_recommendation')).toBe(true);
    expect(plan.actions.some((a) => a.kind === 'calendar_reminder')).toBe(true);
    expect(plan.actions.some((a) => a.kind === 'user_task')).toBe(true);
    expect(plan.abstentions.some((a) => a.topic.includes('Satellite'))).toBe(true);
    expect(plan.policyChecksPassed.length).toBeGreaterThanOrEqual(3);
  });
});

describe('agri-core v3: traceability privacy & sync conflict detection', () => {
  it('strips all private farmer PII, exact GPS, and financials from public QR view', () => {
    const lotCode = generateLotCode('Soybean', '2026-10-15', 'plot1-2026');
    const pub = buildPublicTraceabilityView({
      lotCode,
      farmId: 'f1',
      farmerName: 'Secret Name',
      farmerPhone: '9876543210',
      exactGpsLat: 18.5204,
      exactGpsLon: 73.8567,
      totalSaleInr: 45000,
      regionLabel: 'Pune District, Maharashtra',
      cropName: 'Soybean',
      variety: 'JS-335',
      sowingDate: '2026-06-20',
      harvestDate: '2026-10-15',
      quantityQtl: 8,
      events: [{ date: '2026-10-15', stage: 'Harvest', description: 'Harvested and bagged' }],
    });
    const serialized = JSON.stringify(pub);
    expect(serialized).not.toContain('Secret Name');
    expect(serialized).not.toContain('9876543210');
    expect(serialized).not.toContain('18.5204');
    expect(serialized).not.toContain('45000');
    expect(pub.certificationDisclaimer).toContain('Does not imply organic');
  });

  it('detects concurrent conflicts on financial records and computes backoff', () => {
    const c = detectSyncConflict({
      entityType: 'ledger',
      localUpdatedAt: '2026-12-21T10:00:00Z',
      serverUpdatedAt: '2026-12-21T10:05:00Z',
      baseUpdatedAt: '2026-12-21T09:00:00Z',
    });
    expect(c.hasConflict).toBe(true);
    expect(c.resolutionRequired).toBe(true);
    expect(nextRetryDelayMs(1)).toBe(2000);
    expect(nextRetryDelayMs(3)).toBe(8000);
  });
});
