import cropsData from '../../../reference-data/crops.json' with { type: 'json' };
import type { CropDefinition, CropSeason, ReviewStatus, SoilTypeKey, WaterNeed } from './types.js';

export const ALL_CROPS: CropDefinition[] = cropsData.crops as CropDefinition[];

export interface CropSuitabilityInput {
  season?: CropSeason;
  month?: number; // 1-12
  soilPh?: number | null;
  soilType?: SoilTypeKey | null;
  avgTempC?: number | null;
  availableWater?: WaterNeed | null;
}

export interface CropFactorBreakdown {
  factor: 'season' | 'soilType' | 'ph' | 'temperature' | 'water';
  status: 'good' | 'caution' | 'risk' | 'missing';
  points: number;
  maxPoints: number;
  detail: string;
}

export interface CropScoreResult {
  crop: CropDefinition;
  score: number; // 0-100 across evaluated factors
  evaluatedMax: number;
  confidence: 'high' | 'medium' | 'low';
  factors: CropFactorBreakdown[];
  goodSummary: string[];
  riskSummary: string[];
  missingSummary: string[];
}

export interface CropRecommendationOutput {
  results: CropScoreResult[];
  reviewStatus: ReviewStatus;
  sources: string[];
  retrievedDate: string;
  disclaimer: string;
}

const WATER_RANK: Record<WaterNeed, number> = { low: 1, medium: 2, high: 3 };

export function scoreCrop(
  crop: CropDefinition,
  input: CropSuitabilityInput
): CropScoreResult {
  const factors: CropFactorBreakdown[] = [];

  // 1. Season / sowing month (25 pts)
  if (input.season || input.month !== undefined) {
    const seasonMatch =
      input.season &&
      (crop.seasons.includes(input.season) || crop.seasons.includes('annual'));
    const monthMatch =
      input.month !== undefined && crop.sowingMonths.includes(input.month);
    if (seasonMatch || monthMatch) {
      factors.push({
        factor: 'season',
        status: 'good',
        points: 25,
        maxPoints: 25,
        detail: `Fits ${input.season ?? `month ${input.month}`} sowing window.`,
      });
    } else {
      factors.push({
        factor: 'season',
        status: 'risk',
        points: 0,
        maxPoints: 25,
        detail: `Outside typical sowing window (${crop.seasons.join(', ')}, months ${crop.sowingMonths.join(', ')}).`,
      });
    }
  } else {
    factors.push({
      factor: 'season',
      status: 'missing',
      points: 0,
      maxPoints: 0,
      detail: 'Season not specified.',
    });
  }

  // 2. Soil type (20 pts)
  if (input.soilType) {
    const ok = crop.suitableSoils.includes(input.soilType);
    factors.push({
      factor: 'soilType',
      status: ok ? 'good' : 'caution',
      points: ok ? 20 : 6,
      maxPoints: 20,
      detail: ok
        ? `Matches ${input.soilType.replace('_', ' ')} soil.`
        : `Prefers ${crop.suitableSoils.map((s) => s.replace('_', ' ')).join(', ')}.`,
    });
  } else {
    factors.push({
      factor: 'soilType',
      status: 'missing',
      points: 0,
      maxPoints: 0,
      detail: 'Soil type not provided.',
    });
  }

  // 3. Soil pH (20 pts)
  if (input.soilPh !== null && input.soilPh !== undefined && Number.isFinite(input.soilPh)) {
    const [minPh, maxPh] = crop.phRange;
    if (input.soilPh >= minPh && input.soilPh <= maxPh) {
      factors.push({
        factor: 'ph',
        status: 'good',
        points: 20,
        maxPoints: 20,
        detail: `Soil pH ${input.soilPh} is inside ideal range (${minPh}–${maxPh}).`,
      });
    } else if (input.soilPh >= minPh - 0.5 && input.soilPh <= maxPh + 0.5) {
      factors.push({
        factor: 'ph',
        status: 'caution',
        points: 10,
        maxPoints: 20,
        detail: `Soil pH ${input.soilPh} is slightly outside ideal range (${minPh}–${maxPh}).`,
      });
    } else {
      factors.push({
        factor: 'ph',
        status: 'risk',
        points: 2,
        maxPoints: 20,
        detail: `Soil pH ${input.soilPh} is outside recommended range (${minPh}–${maxPh}).`,
      });
    }
  } else {
    factors.push({
      factor: 'ph',
      status: 'missing',
      points: 0,
      maxPoints: 0,
      detail: 'Measured soil pH not available.',
    });
  }

  // 4. Temperature (15 pts)
  if (input.avgTempC !== null && input.avgTempC !== undefined && Number.isFinite(input.avgTempC)) {
    const [minT, maxT] = crop.tempC;
    if (input.avgTempC >= minT && input.avgTempC <= maxT) {
      factors.push({
        factor: 'temperature',
        status: 'good',
        points: 15,
        maxPoints: 15,
        detail: `Temperature ${input.avgTempC}°C matches range (${minT}–${maxT}°C).`,
      });
    } else if (input.avgTempC >= minT - 4 && input.avgTempC <= maxT + 4) {
      factors.push({
        factor: 'temperature',
        status: 'caution',
        points: 7,
        maxPoints: 15,
        detail: `Temperature ${input.avgTempC}°C is near crop limit (${minT}–${maxT}°C).`,
      });
    } else {
      factors.push({
        factor: 'temperature',
        status: 'risk',
        points: 0,
        maxPoints: 15,
        detail: `Temperature ${input.avgTempC}°C is outside range (${minT}–${maxT}°C).`,
      });
    }
  } else {
    factors.push({
      factor: 'temperature',
      status: 'missing',
      points: 0,
      maxPoints: 0,
      detail: 'Temperature forecast not available.',
    });
  }

  // 5. Water availability (20 pts)
  if (input.availableWater) {
    const avail = WATER_RANK[input.availableWater];
    const need = WATER_RANK[crop.waterNeed];
    if (avail >= need) {
      factors.push({
        factor: 'water',
        status: 'good',
        points: 20,
        maxPoints: 20,
        detail: `Your water availability (${input.availableWater}) meets crop need (${crop.waterNeed}).`,
      });
    } else if (need - avail === 1) {
      factors.push({
        factor: 'water',
        status: 'caution',
        points: 8,
        maxPoints: 20,
        detail: `Water need (${crop.waterNeed}) slightly exceeds available water (${input.availableWater}).`,
      });
    } else {
      factors.push({
        factor: 'water',
        status: 'risk',
        points: 0,
        maxPoints: 20,
        detail: `High risk: crop water need (${crop.waterNeed}) exceeds your irrigation (${input.availableWater}).`,
      });
    }
  } else {
    factors.push({
      factor: 'water',
      status: 'missing',
      points: 0,
      maxPoints: 0,
      detail: 'Irrigation / water availability not provided.',
    });
  }

  const earned = factors.reduce((s, f) => s + f.points, 0);
  const evaluatedMax = factors.reduce((s, f) => s + f.maxPoints, 0);
  const score = evaluatedMax > 0 ? Math.round((earned / evaluatedMax) * 100) : 0;

  let confidence: CropScoreResult['confidence'] = 'low';
  if (evaluatedMax >= 80) confidence = 'high';
  else if (evaluatedMax >= 45) confidence = 'medium';

  return {
    crop,
    score,
    evaluatedMax,
    confidence,
    factors,
    goodSummary: factors.filter((f) => f.status === 'good').map((f) => f.detail),
    riskSummary: factors
      .filter((f) => f.status === 'risk' || f.status === 'caution')
      .map((f) => f.detail),
    missingSummary: factors.filter((f) => f.status === 'missing').map((f) => f.detail),
  };
}

export function recommendCrops(
  input: CropSuitabilityInput
): CropRecommendationOutput {
  const results = ALL_CROPS.map((crop) => scoreCrop(crop, input)).sort(
    (a, b) => b.score - a.score
  );
  return {
    results,
    reviewStatus: cropsData.reviewStatus as ReviewStatus,
    sources: cropsData.sources,
    retrievedDate: cropsData.retrievedDate,
    disclaimer:
      'Rule-based suitability estimate only (no ML accuracy claim). Confirm local variety and sowing dates with your Krishi Vigyan Kendra (KVK).',
  };
}
