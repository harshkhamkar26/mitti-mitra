export type ProvenanceTag =
  | 'measured'
  | 'extracted_unverified'
  | 'estimated'
  | 'not_available';

export type ReviewStatus = 'needs_agronomist_review' | 'agronomist_reviewed';

export type LandUnit = 'acre' | 'guntha' | 'hectare' | 'bigha';

export type BighaStateKey =
  | 'uttar_pradesh_pucca'
  | 'rajasthan_pucca'
  | 'rajasthan_kachcha'
  | 'bihar'
  | 'gujarat'
  | 'punjab_haryana'
  | 'west_bengal'
  | 'maharashtra';

export type SoilParameterKey =
  | 'ph'
  | 'ec'
  | 'oc'
  | 'n'
  | 'p'
  | 'k'
  | 's'
  | 'zn'
  | 'fe'
  | 'cu'
  | 'mn'
  | 'b';

export type BandStatus = 'low' | 'medium' | 'high';

export type SoilTypeKey =
  | 'sand'
  | 'sandy_loam'
  | 'loam'
  | 'silt_loam'
  | 'clay_loam'
  | 'clay';

export type WaterNeed = 'low' | 'medium' | 'high';
export type CropSeason = 'kharif' | 'rabi' | 'zaid' | 'annual';

export interface SoilMeasurement {
  value: number | null;
  provenance: ProvenanceTag;
}

export type SoilSampleInput = Partial<Record<SoilParameterKey, SoilMeasurement>>;

export interface SoilRatingItem {
  parameter: SoilParameterKey;
  label: string;
  unit: string;
  value: number | null;
  provenance: ProvenanceTag;
  status: BandStatus | 'not_available';
  bandLabel: string;
  adviceKey: string;
  sourceUrl: string;
}

export interface SoilRatingResult {
  items: SoilRatingItem[];
  summaryCounts: { low: number; medium: number; high: number; unavailable: number };
  hasAnyMeasured: boolean;
  hasAnyEstimated: boolean;
  sourceName: string;
  sourceUrl: string;
  retrievedDate: string;
  reviewStatus: ReviewStatus;
}

export interface CropDefinition {
  id: string;
  name: string;
  seasons: CropSeason[];
  sowingMonths: number[];
  durationDays: number;
  phRange: [number, number];
  tempC: [number, number];
  waterNeed: WaterNeed;
  suitableSoils: SoilTypeKey[];
  kc: { ini: number; mid: number; end: number };
  stageDays: { ini: number; dev: number; mid: number; late: number };
  rootDepthM: number;
  depletionFractionP: number;
  costPerAcreInr: number | null;
  costNote: string;
  mainRisks: string[];
  sourceUrl: string;
}

export interface DailyWeatherPoint {
  date: string;
  tempMaxC: number;
  tempMinC: number;
  precipMm: number;
  precipProbPct: number;
  et0Mm: number;
  windMaxKmh: number;
}
