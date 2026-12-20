import soilBandsData from '../../../reference-data/soil-bands.json' with { type: 'json' };
import type {
  BandStatus,
  ReviewStatus,
  SoilParameterKey,
  SoilRatingItem,
  SoilRatingResult,
  SoilSampleInput,
  SoilTypeKey,
} from './types.js';

export const SOIL_PARAMETER_KEYS: SoilParameterKey[] = [
  'ph',
  'ec',
  'oc',
  'n',
  'p',
  'k',
  's',
  'zn',
  'fe',
  'cu',
  'mn',
  'b',
];

interface BandRule {
  status: BandStatus;
  label: string;
  minInclusive?: number;
  minExclusive?: number;
  maxInclusive?: number;
  maxExclusive?: number;
  adviceKey: string;
}

export function getSoilParameterMeta(key: SoilParameterKey) {
  return soilBandsData.parameters[key];
}

function matchesBand(value: number, band: BandRule): boolean {
  if (band.minInclusive !== undefined && value < band.minInclusive) return false;
  if (band.minExclusive !== undefined && value <= band.minExclusive) return false;
  if (band.maxInclusive !== undefined && value > band.maxInclusive) return false;
  if (band.maxExclusive !== undefined && value >= band.maxExclusive) return false;
  return true;
}

export function rateSoilParameter(
  parameter: SoilParameterKey,
  value: number | null | undefined,
  provenance: SoilRatingItem['provenance']
): SoilRatingItem {
  const def = soilBandsData.parameters[parameter];
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return {
      parameter,
      label: def.label,
      unit: def.unit,
      value: null,
      provenance: 'not_available',
      status: 'not_available',
      bandLabel: 'Not available',
      adviceKey: 'soil.advice.unavailable',
      sourceUrl: def.sourceUrl,
    };
  }

  const matched = (def.bands as BandRule[]).find((b) => matchesBand(value, b));
  if (!matched) {
    return {
      parameter,
      label: def.label,
      unit: def.unit,
      value,
      provenance,
      status: 'not_available',
      bandLabel: 'Out of band range',
      adviceKey: 'soil.advice.outOfRange',
      sourceUrl: def.sourceUrl,
    };
  }

  return {
    parameter,
    label: def.label,
    unit: def.unit,
    value,
    provenance,
    status: matched.status,
    bandLabel: matched.label,
    adviceKey: matched.adviceKey,
    sourceUrl: def.sourceUrl,
  };
}

export function rateSoilSample(sample: SoilSampleInput): SoilRatingResult {
  const items = SOIL_PARAMETER_KEYS.map((key) => {
    const entry = sample[key];
    if (!entry) return rateSoilParameter(key, null, 'not_available');
    return rateSoilParameter(key, entry.value, entry.provenance);
  });

  const summaryCounts = { low: 0, medium: 0, high: 0, unavailable: 0 };
  let hasAnyMeasured = false;
  let hasAnyEstimated = false;

  for (const item of items) {
    if (item.status === 'not_available') summaryCounts.unavailable++;
    else summaryCounts[item.status]++;
    if (item.provenance === 'measured' && item.value !== null) hasAnyMeasured = true;
    if (item.provenance === 'estimated' && item.value !== null) hasAnyEstimated = true;
  }

  return {
    items,
    summaryCounts,
    hasAnyMeasured,
    hasAnyEstimated,
    sourceName: soilBandsData.sourceName,
    sourceUrl: soilBandsData.sourceUrl,
    retrievedDate: soilBandsData.retrievedDate,
    reviewStatus: soilBandsData.reviewStatus as ReviewStatus,
  };
}

export interface SoilObservationInput {
  soilColor: 'black' | 'red' | 'brown' | 'light_sandy';
  textureFeel: 'sticky_clay' | 'crumbly_loam' | 'gritty_sand';
  previousCrop: 'cereal' | 'legume' | 'cotton_oilseed' | 'unknown';
  irrigation: 'irrigated' | 'rainfed';
}

export interface CoarseSoilEstimate {
  inferredSoilType: SoilTypeKey;
  provenance: 'estimated';
  label: string;
  guidanceNotes: string[];
  limitations: string;
  nextStep: string;
}

/**
 * Coarse visual estimate path for farmers with NO lab soil test.
 * Never fabricates numeric N, P, K, or pH measurements!
 */
export function estimateSoilFromObservation(
  obs: SoilObservationInput
): CoarseSoilEstimate {
  let inferredSoilType: SoilTypeKey = 'loam';
  if (obs.textureFeel === 'sticky_clay') {
    inferredSoilType = obs.soilColor === 'black' ? 'clay' : 'clay_loam';
  } else if (obs.textureFeel === 'gritty_sand') {
    inferredSoilType = obs.soilColor === 'light_sandy' ? 'sand' : 'sandy_loam';
  } else {
    inferredSoilType = obs.soilColor === 'black' ? 'clay_loam' : 'loam';
  }

  const guidanceNotes: string[] = [];
  if (obs.soilColor === 'black') {
    guidanceNotes.push(
      'Black soils usually hold water longer; avoid over-irrigation and watch for drainage issues in heavy rain.'
    );
  } else if (obs.soilColor === 'red') {
    guidanceNotes.push(
      'Red soils often drain fast and may benefit from adding well-rotted compost or FYM to build moisture holding.'
    );
  } else if (obs.soilColor === 'light_sandy') {
    guidanceNotes.push(
      'Light sandy soils drain quickly and need lighter, more frequent irrigation and organic matter.'
    );
  }

  if (obs.previousCrop === 'legume') {
    guidanceNotes.push(
      'Previous legume crop (soybean/tur/gram) leaves some biological nitrogen benefit — confirm exact N dose via a soil test before applying heavy urea.'
    );
  } else if (obs.previousCrop === 'cereal' || obs.previousCrop === 'cotton_oilseed') {
    guidanceNotes.push(
      'Previous non-legume crop removes more soil nitrogen; rotating with a pulse/legume helps soil health.'
    );
  }

  if (obs.irrigation === 'rainfed') {
    guidanceNotes.push(
      'Under rainfed conditions, prefer lower water-need crops (e.g., gram, tur) and mulching to conserve moisture.'
    );
  }

  return {
    inferredSoilType,
    provenance: 'estimated',
    label: 'Estimate, not a measurement',
    guidanceNotes,
    limitations:
      'Visual soil observation cannot measure pH, EC, Nitrogen, Phosphorus, Potassium, or micronutrients. No nutrient numbers are invented.',
    nextStep:
      'Collect a soil sample (8-10 zig-zag spots, 15 cm deep) and submit it to your nearest Krishi Vigyan Kendra (KVK) or Soil Health Card lab.',
  };
}
