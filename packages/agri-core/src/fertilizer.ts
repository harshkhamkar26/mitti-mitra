import fertRulesData from '../../../reference-data/fertilizer-rules.json' with { type: 'json' };
import { rateSoilParameter } from './soil.js';
import type { BandStatus, ReviewStatus, SoilSampleInput } from './types.js';

const HA_TO_ACRE = 0.40468564224; // 1 acre = 0.4047 ha

export interface FertilizerSplitTask {
  date: string;
  dayOffset: number;
  stage: string;
  ureaKgPerAcre: number;
  sspKgPerAcre: number;
  mopKgPerAcre: number;
  weatherGate: string;
}

export interface FertilizerPlanAvailable {
  available: true;
  cropId: string;
  region: string;
  condition: string;
  totalAcres: number;
  adjustmentBasis: {
    nStatus: BandStatus | 'default_medium';
    pStatus: BandStatus | 'default_medium';
    kStatus: BandStatus | 'default_medium';
    note: string;
  };
  perAcreKg: {
    n: number;
    p2o5: number;
    k2o: number;
    urea: number;
    ssp: number;
    mop: number;
  };
  forFieldKg: {
    urea: number;
    ssp: number;
    mop: number;
  };
  schedule: FertilizerSplitTask[];
  organicOptions: string[];
  costPerAcreInr: number | null;
  costNote: string;
  sourceName: string;
  sourceUrl: string;
  retrievedDate: string;
  reviewStatus: ReviewStatus;
}

export interface FertilizerPlanUnavailable {
  available: false;
  cropId: string;
  region: string;
  message: string;
}

export type FertilizerPlanResult = FertilizerPlanAvailable | FertilizerPlanUnavailable;

export function computeFertilizerPlan(params: {
  cropId: string;
  region: string;
  condition?: 'irrigated' | 'rainfed' | 'general';
  acres: number;
  sowingDate: string; // YYYY-MM-DD
  soilSample?: SoilSampleInput;
}): FertilizerPlanResult {
  const { cropId, region, condition, acres, sowingDate, soilSample } = params;
  const matching = fertRulesData.rules.filter(
    (r) => r.cropId === cropId && r.region.toLowerCase() === region.toLowerCase()
  );

  const rule =
    matching.find((r) => condition && r.condition === condition) ??
    matching.find((r) => r.condition === 'general') ??
    matching[0];

  if (!rule) {
    return {
      available: false,
      cropId,
      region,
      message:
        'No sourced recommendation available for this crop and region. Ask your KVK or call the Kisan Call Centre (1800-180-1551).',
    };
  }

  const mults = fertRulesData.shcAdjustmentMultipliers;
  const nBand = soilSample?.n?.value != null
    ? rateSoilParameter('n', soilSample.n.value, soilSample.n.provenance).status
    : 'not_available';
  const pBand = soilSample?.p?.value != null
    ? rateSoilParameter('p', soilSample.p.value, soilSample.p.provenance).status
    : 'not_available';
  const kBand = soilSample?.k?.value != null
    ? rateSoilParameter('k', soilSample.k.value, soilSample.k.provenance).status
    : 'not_available';

  const nStatus = nBand === 'not_available' ? 'default_medium' : nBand;
  const pStatus = pBand === 'not_available' ? 'default_medium' : pBand;
  const kStatus = kBand === 'not_available' ? 'default_medium' : kBand;

  const nMult = nStatus === 'default_medium' ? 1.0 : mults[nStatus];
  const pMult = pStatus === 'default_medium' ? 1.0 : mults[pStatus];
  const kMult = kStatus === 'default_medium' ? 1.0 : mults[kStatus];

  const nPerAcre = round1(rule.nKgHa * HA_TO_ACRE * nMult);
  const pPerAcre = round1(rule.p2o5KgHa * HA_TO_ACRE * pMult);
  const kPerAcre = round1(rule.k2oKgHa * HA_TO_ACRE * kMult);

  const frac = fertRulesData.fertilizerContent;
  const ureaPerAcre = round1(nPerAcre / frac.ureaN);
  const sspPerAcre = round1(pPerAcre / frac.sspP2O5);
  const mopPerAcre = kPerAcre > 0 ? round1(kPerAcre / frac.mopK2O) : 0;

  const schedule: FertilizerSplitTask[] = rule.splits.map((split) => ({
    date: addDays(sowingDate, split.dayOffset),
    dayOffset: split.dayOffset,
    stage: split.stage,
    ureaKgPerAcre: round1(ureaPerAcre * (split.nPct / 100)),
    sspKgPerAcre: round1(sspPerAcre * (split.pPct / 100)),
    mopKgPerAcre: round1(mopPerAcre * (split.kPct / 100)),
    weatherGate: 'Skip if heavy rain is forecast within 48 hours.',
  }));

  const anyMeasured =
    nStatus !== 'default_medium' ||
    pStatus !== 'default_medium' ||
    kStatus !== 'default_medium';

  return {
    available: true,
    cropId,
    region: rule.region,
    condition: rule.condition,
    totalAcres: round1(acres),
    adjustmentBasis: {
      nStatus,
      pStatus,
      kStatus,
      note: anyMeasured
        ? 'Adjusted from base university RDF using SHC guideline (+25% Low / 100% Medium / -25% High). Verify final dose with your KVK.'
        : 'Base university RDF shown (no confirmed N/P/K soil test supplied yet). Do a soil test to avoid over- or under-applying.',
    },
    perAcreKg: {
      n: nPerAcre,
      p2o5: pPerAcre,
      k2o: kPerAcre,
      urea: ureaPerAcre,
      ssp: sspPerAcre,
      mop: mopPerAcre,
    },
    forFieldKg: {
      urea: round1(ureaPerAcre * acres),
      ssp: round1(sspPerAcre * acres),
      mop: round1(mopPerAcre * acres),
    },
    schedule,
    organicOptions: rule.organicOptions,
    costPerAcreInr: null,
    costNote: 'No verified local dealer price feed configured; check your local cooperative / agro-center.',
    sourceName: rule.sourceName,
    sourceUrl: rule.sourceUrl,
    retrievedDate: rule.retrievedDate,
    reviewStatus: rule.reviewStatus as ReviewStatus,
  };
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
