import { describe, expect, it } from 'vitest';
import {
  ALL_CROPS,
  computeFertilizerPlan,
  computeIrrigationAdvice,
  computeKcForDay,
  computePerAcreProfit,
  computeSoilWaterCapacity,
  computeWeatherAlerts,
  compareSoilReports,
  convertLandArea,
  estimateSoilFromObservation,
  generateCropCalendar,
  parseLedgerEntry,
  rateSoilParameter,
  rateSoilSample,
  recommendCrops,
} from './index.js';

describe('agri-core: land unit conversions', () => {
  it('converts 1 acre to 40 gunthas and ~0.4047 ha', () => {
    const res = convertLandArea(1, 'acre');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.gunthas).toBe(40);
      expect(res.hectares).toBeCloseTo(0.4047, 4);
    }
  });

  it('converts 20 gunthas to 0.5 acres', () => {
    const res = convertLandArea(20, 'guntha');
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.acres).toBe(0.5);
  });

  it('refuses bigha conversion without state', () => {
    const res = convertLandArea(2, 'bigha');
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe('bigha_state_required');
  });

  it('refuses bigha conversion for Maharashtra honestly', () => {
    const res = convertLandArea(2, 'bigha', 'maharashtra');
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe('bigha_not_used_in_state');
  });

  it('converts Gujarat and UP bigha using state-specific factors', () => {
    const guj = convertLandArea(5, 'bigha', 'gujarat');
    const up = convertLandArea(5, 'bigha', 'uttar_pradesh_pucca');
    expect(guj.ok && up.ok).toBe(true);
    if (guj.ok && up.ok) {
      expect(guj.acres).toBeCloseTo(2.0, 2);
      expect(up.acres).toBeCloseTo(3.125, 3);
    }
  });

  it('rejects zero or negative land area', () => {
    expect(convertLandArea(0, 'acre').ok).toBe(false);
    expect(convertLandArea(-1, 'hectare').ok).toBe(false);
  });
});

describe('agri-core: soil rating (SHC / ICAR)', () => {
  it('rates pH, OC, N, P, K accurately against SHC thresholds', () => {
    expect(rateSoilParameter('ph', 6.8, 'measured').status).toBe('medium');
    expect(rateSoilParameter('ph', 5.8, 'measured').status).toBe('low');
    expect(rateSoilParameter('ph', 8.8, 'measured').status).toBe('high');
    expect(rateSoilParameter('oc', 0.4, 'measured').status).toBe('low');
    expect(rateSoilParameter('oc', 0.6, 'measured').status).toBe('medium');
    expect(rateSoilParameter('oc', 0.9, 'measured').status).toBe('high');
    expect(rateSoilParameter('n', 250, 'measured').status).toBe('low');
    expect(rateSoilParameter('p', 9, 'measured').status).toBe('low');
    expect(rateSoilParameter('k', 300, 'measured').status).toBe('high');
    expect(rateSoilParameter('zn', 0.4, 'measured').status).toBe('low');
    expect(rateSoilParameter('zn', 0.8, 'measured').status).toBe('medium');
  });

  it('marks missing parameters as not_available and preserves provenance', () => {
    const res = rateSoilSample({ n: { value: 240, provenance: 'measured' } });
    expect(res.hasAnyMeasured).toBe(true);
    expect(res.summaryCounts.low).toBe(1);
    expect(res.summaryCounts.unavailable).toBe(11);
    expect(res.reviewStatus).toBe('needs_agronomist_review');
  });

  it('estimate path never fabricates numeric nutrient readings', () => {
    const est = estimateSoilFromObservation({
      soilColor: 'black',
      textureFeel: 'sticky_clay',
      previousCrop: 'legume',
      irrigation: 'rainfed',
    });
    expect(est.provenance).toBe('estimated');
    expect(est.inferredSoilType).toBe('clay');
    expect(est.label).toBe('Estimate, not a measurement');
  });
});

describe('agri-core: crop suitability', () => {
  it('ranks wheat high for rabi cool loam conditions and lowers confidence when data missing', () => {
    const full = recommendCrops({
      season: 'rabi',
      month: 11,
      soilPh: 6.8,
      soilType: 'loam',
      avgTempC: 20,
      availableWater: 'medium',
    });
    const wheat = full.results.find((r) => r.crop.id === 'wheat')!;
    expect(wheat.score).toBe(100);
    expect(wheat.confidence).toBe('high');

    const sparse = recommendCrops({ season: 'rabi' });
    expect(sparse.results[0].confidence).toBe('low');
    expect(sparse.results[0].missingSummary.length).toBeGreaterThan(0);
  });
});

describe('agri-core: FAO-56 water balance & alerts', () => {
  const wheat = ALL_CROPS.find((c) => c.id === 'wheat')!;

  it('computes TAW and RAW per FAO-56 Eq. 82', () => {
    const cap = computeSoilWaterCapacity('loam', 1.0, 0.55);
    expect(cap.tawMm).toBeCloseTo(130, 1);
    expect(cap.rawMm).toBeCloseTo(71.5, 1);
  });

  it('interpolates Kc across growth stages', () => {
    expect(computeKcForDay(wheat, 10).stage).toBe('initial');
    expect(computeKcForDay(wheat, 10).kc).toBe(wheat.kc.ini);
    expect(computeKcForDay(wheat, 70).stage).toBe('mid_season');
    expect(computeKcForDay(wheat, 70).kc).toBe(wheat.kc.mid);
    const devKc = computeKcForDay(wheat, 35).kc;
    expect(devKc).toBeGreaterThan(wheat.kc.ini);
    expect(devKc).toBeLessThan(wheat.kc.mid);
  });

  it('recommends skipping irrigation when significant rain is likely', () => {
    const advice = computeIrrigationAdvice({
      crop: wheat,
      soilType: 'loam',
      dayAfterSowing: 60,
      forecast: [
        { date: '2026-12-20', tempMaxC: 28, tempMinC: 15, precipMm: 10, precipProbPct: 75, et0Mm: 4, windMaxKmh: 8 },
        { date: '2026-12-21', tempMaxC: 27, tempMinC: 14, precipMm: 2, precipProbPct: 50, et0Mm: 3.5, windMaxKmh: 9 },
      ],
    });
    expect(advice.action).toBe('skip_rain_expected');
    expect(advice.etcMmToday).toBeCloseTo(4 * wheat.kc.mid, 2);
  });

  it('triggers IMD heavy rain, heat, frost, and spray wind alerts', () => {
    const alerts = computeWeatherAlerts([
      { date: '2026-12-20', tempMaxC: 46, tempMinC: 3, precipMm: 70, precipProbPct: 90, et0Mm: 6, windMaxKmh: 22 },
    ]);
    const types = alerts.map((a) => a.type);
    expect(types).toContain('heavy_rain');
    expect(types).toContain('heat_stress');
    expect(types).toContain('frost_risk');
    expect(types).toContain('high_wind_spray');
  });
});

describe('agri-core: fertilizer arithmetic & honesty', () => {
  it('computes Maharashtra irrigated wheat RDF converted to kg/acre and Urea/SSP/MOP', () => {
    const plan = computeFertilizerPlan({
      cropId: 'wheat',
      region: 'Maharashtra',
      condition: 'irrigated',
      acres: 2,
      sowingDate: '2026-11-15',
      soilSample: {
        n: { value: 200, provenance: 'measured' }, // low -> +25%
        p: { value: 15, provenance: 'measured' },  // medium -> 100%
        k: { value: 320, provenance: 'measured' }, // high -> -25%
      },
    });
    expect(plan.available).toBe(true);
    if (plan.available) {
      expect(plan.adjustmentBasis.nStatus).toBe('low');
      expect(plan.adjustmentBasis.kStatus).toBe('high');
      expect(plan.perAcreKg.urea).toBeGreaterThan(0);
      expect(plan.forFieldKg.urea).toBeCloseTo(plan.perAcreKg.urea * 2, 0);
      expect(plan.schedule).toHaveLength(3);
      expect(plan.costPerAcreInr).toBeNull();
    }
  });

  it('refuses to invent a dose for an unsourced crop/region', () => {
    const plan = computeFertilizerPlan({
      cropId: 'dragonfruit',
      region: 'UnknownState',
      acres: 1,
      sowingDate: '2026-07-01',
    });
    expect(plan.available).toBe(false);
  });
});

describe('agri-core: crop calendar & ledger parser', () => {
  it('generates dated milestones from sowing date', () => {
    const soy = ALL_CROPS.find((c) => c.id === 'soybean')!;
    const cal = generateCropCalendar(soy, '2026-06-20');
    expect(cal.length).toBeGreaterThanOrEqual(5);
    expect(cal[0].date).toBe('2026-06-13');
  });

  it('parses English and Devanagari voice ledger phrases', () => {
    const en = parseLedgerEntry('4000 rupees seed, 2 acres soybean');
    expect(en.type).toBe('expense');
    expect(en.amountInr).toBe(4000);
    expect(en.acres).toBe(2);
    expect(en.category).toBe('seed');
    expect(en.needsConfirmation).toBe(true);

    const mr = parseLedgerEntry('५००० रुपये बियाणे २ एकर');
    expect(mr.amountInr).toBe(5000);
    expect(mr.acres).toBe(2);
    expect(mr.category).toBe('seed');

    const sale = parseLedgerEntry('Sold wheat 18000 rupees');
    expect(sale.type).toBe('income');
    expect(sale.amountInr).toBe(18000);
  });
});

describe('agri-core: soil comparison & per-acre profit analytics', () => {
  it('computes deltas and status shifts between previous and current soil reports', () => {
    const rows = compareSoilReports(
      { n: { value: 240, provenance: 'measured' }, ph: { value: 6.8, provenance: 'measured' } },
      { n: { value: 300, provenance: 'measured' }, ph: { value: 6.8, provenance: 'measured' } }
    );
    const nRow = rows.find((r) => r.parameter === 'n')!;
    expect(nRow.delta).toBe(60);
    expect(nRow.direction).toBe('up');
    expect(nRow.previousStatus).toBe('low');
    expect(nRow.currentStatus).toBe('medium');

    const phRow = rows.find((r) => r.parameter === 'ph')!;
    expect(phRow.direction).toBe('unchanged');
  });

  it('computes per-acre expense, income, net profit, and MSP break-even yield', () => {
    const s = computePerAcreProfit(
      [
        { type: 'expense', amountInr: 10440 },
        { type: 'income', amountInr: 20440 },
      ],
      2,
      2610
    );
    expect(s.netProfitInr).toBe(10000);
    expect(s.expensePerAcreInr).toBe(5220);
    expect(s.netProfitPerAcreInr).toBe(5000);
    expect(s.breakEvenQuintalsTotal).toBe(4);
    expect(s.breakEvenQuintalsPerAcre).toBe(2);
  });
});
