import soilWaterData from '../../../reference-data/soil-water-fao56.json' with { type: 'json' };
import type { CropDefinition, DailyWeatherPoint, SoilTypeKey } from './types.js';

export type GrowthStage = 'initial' | 'development' | 'mid_season' | 'late_season';

export interface KcResult {
  stage: GrowthStage;
  kc: number;
  dayInCrop: number;
}

/**
 * FAO-56 single crop coefficient piecewise curve.
 */
export function computeKcForDay(crop: CropDefinition, dayAfterSowing: number): KcResult {
  const d = Math.max(0, Math.floor(dayAfterSowing));
  const { ini, dev, mid, late } = crop.stageDays;
  const endIni = ini;
  const endDev = endIni + dev;
  const endMid = endDev + mid;
  const endLate = endMid + late;

  if (d <= endIni) {
    return { stage: 'initial', kc: crop.kc.ini, dayInCrop: d };
  }
  if (d <= endDev) {
    const frac = (d - endIni) / Math.max(1, dev);
    const kc = round2(crop.kc.ini + frac * (crop.kc.mid - crop.kc.ini));
    return { stage: 'development', kc, dayInCrop: d };
  }
  if (d <= endMid) {
    return { stage: 'mid_season', kc: crop.kc.mid, dayInCrop: d };
  }
  if (d <= endLate) {
    const frac = (d - endMid) / Math.max(1, late);
    const kc = round2(crop.kc.mid - frac * (crop.kc.mid - crop.kc.end));
    return { stage: 'late_season', kc, dayInCrop: d };
  }
  return { stage: 'late_season', kc: crop.kc.end, dayInCrop: d };
}

/**
 * FAO-56 Equation 82: TAW = 1000 * (FC - WP) * Zr
 * RAW = p * TAW
 */
export function computeSoilWaterCapacity(
  soilType: SoilTypeKey,
  rootDepthM: number,
  depletionFractionP: number
) {
  const soil = soilWaterData.soilTypes[soilType];
  const tawMm = 1000 * (soil.fc - soil.wp) * rootDepthM;
  const rawMm = depletionFractionP * tawMm;
  return {
    fc: soil.fc,
    wp: soil.wp,
    tawMm: round2(tawMm),
    rawMm: round2(rawMm),
    source: soil.source,
  };
}

export interface IrrigationAdvice {
  action: 'irrigate_today' | 'irrigate_soon' | 'skip_rain_expected' | 'hold_moisture_ok';
  daysUntilIrrigation: number | null;
  etcMmToday: number;
  kc: number;
  stage: GrowthStage;
  tawMm: number;
  rawMm: number;
  projectedDepletionMm: number;
  rainExpectedMm48h: number;
  maxRainProb48h: number;
  explanation: string;
  formulaSource: string;
}

/**
 * Simplified daily FAO-56 water balance over the forecast window.
 * Assumes effective rainfall = 80% of daily rain >= 2 mm (conservative field assumption).
 */
export function computeIrrigationAdvice(params: {
  crop: CropDefinition;
  soilType: SoilTypeKey;
  dayAfterSowing: number;
  initialDepletionMm?: number;
  forecast: DailyWeatherPoint[];
}): IrrigationAdvice {
  const { crop, soilType, dayAfterSowing, forecast } = params;
  const { tawMm, rawMm } = computeSoilWaterCapacity(
    soilType,
    crop.rootDepthM,
    crop.depletionFractionP
  );

  const depletion = Math.min(
    tawMm,
    Math.max(0, params.initialDepletionMm ?? rawMm * 0.55)
  );

  const today = forecast[0];
  const kcInfo = computeKcForDay(crop, dayAfterSowing);
  const etcToday = today ? round2(today.et0Mm * kcInfo.kc) : 0;

  const rain48h = forecast
    .slice(0, 2)
    .reduce((sum, day) => sum + (day.precipMm || 0), 0);
  const maxRainProb48h = forecast
    .slice(0, 2)
    .reduce((m, day) => Math.max(m, day.precipProbPct || 0), 0);

  let daysUntilIrrigation: number | null = null;
  let runningDepletion = depletion;

  for (let i = 0; i < forecast.length; i++) {
    const day = forecast[i];
    const dayKc = computeKcForDay(crop, dayAfterSowing + i).kc;
    const etc = day.et0Mm * dayKc;
    const effRain = day.precipMm >= 2 ? day.precipMm * 0.8 : 0;
    runningDepletion = Math.max(0, Math.min(tawMm, runningDepletion + etc - effRain));
    if (daysUntilIrrigation === null && runningDepletion >= rawMm) {
      daysUntilIrrigation = i;
    }
  }

  const alerts = soilWaterData.weatherAlerts;
  const skipForRain =
    maxRainProb48h >= alerts.rainSkipIrrigationProbPct &&
    rain48h >= alerts.rainSkipIrrigationMm;

  let action: IrrigationAdvice['action'];
  let explanation: string;

  if (skipForRain) {
    action = 'skip_rain_expected';
    explanation = `Skip irrigation for now: rain likely (${Math.round(maxRainProb48h)}% chance, ~${round2(rain48h)} mm over 48 hours). Today's crop water use (ETc) is ${etcToday} mm.`;
  } else if (daysUntilIrrigation === 0) {
    action = 'irrigate_today';
    explanation = `Soil moisture depletion is estimated to reach the readily available limit (${rawMm} mm). Consider irrigating today (ETc = ${etcToday} mm/day, Kc = ${kcInfo.kc}).`;
  } else if (daysUntilIrrigation !== null && daysUntilIrrigation <= 2) {
    action = 'irrigate_soon';
    explanation = `Plan to irrigate in about ${daysUntilIrrigation} day(s). Today's crop water use (ETc) is ${etcToday} mm (Kc = ${kcInfo.kc}, ${kcInfo.stage.replace('_', ' ')} stage).`;
  } else {
    action = 'hold_moisture_ok';
    explanation = `Estimated soil moisture stays above the stress threshold for the next 3+ days. Check field moisture before irrigating (ETc today = ${etcToday} mm).`;
  }

  return {
    action,
    daysUntilIrrigation,
    etcMmToday: etcToday,
    kc: kcInfo.kc,
    stage: kcInfo.stage,
    tawMm,
    rawMm,
    projectedDepletionMm: round2(runningDepletion),
    rainExpectedMm48h: round2(rain48h),
    maxRainProb48h: Math.round(maxRainProb48h),
    explanation,
    formulaSource:
      'FAO-56 single crop coefficient (ETc = ET0 × Kc, TAW = 1000 × (FC − WP) × Zr, RAW = p × TAW)',
  };
}

export interface WeatherAlert {
  type: 'heavy_rain' | 'heat_stress' | 'frost_risk' | 'high_wind_spray';
  severity: 'warning' | 'caution';
  date: string;
  message: string;
  source: string;
}

export function computeWeatherAlerts(forecast: DailyWeatherPoint[]): WeatherAlert[] {
  const t = soilWaterData.weatherAlerts;
  const alerts: WeatherAlert[] = [];
  for (const day of forecast.slice(0, 3)) {
    if (day.precipMm >= t.rainHeavyMm24h) {
      alerts.push({
        type: 'heavy_rain',
        severity: day.precipMm >= t.rainVeryHeavyMm24h ? 'warning' : 'caution',
        date: day.date,
        message: `Heavy rain forecast (${day.precipMm} mm). Ensure field drainage and delay fertilizer or spraying.`,
        source: t.source,
      });
    }
    if (day.tempMaxC >= t.heatPlainsTempC) {
      alerts.push({
        type: 'heat_stress',
        severity: day.tempMaxC >= t.heatSevereAbsoluteC ? 'warning' : 'caution',
        date: day.date,
        message: `High heat (${day.tempMaxC}°C). Avoid midday field work; monitor young crops for moisture stress.`,
        source: t.source,
      });
    }
    if (day.tempMinC <= t.frostRiskMinTempC) {
      alerts.push({
        type: 'frost_risk',
        severity: 'caution',
        date: day.date,
        message: `Cold night (${day.tempMinC}°C). Sensitive vegetable crops may face cold/frost stress.`,
        source: t.source,
      });
    }
    if (day.windMaxKmh >= t.highWindSprayCutoffKmh) {
      alerts.push({
        type: 'high_wind_spray',
        severity: 'caution',
        date: day.date,
        message: `Strong wind (${day.windMaxKmh} km/h). Avoid spraying to prevent drift.`,
        source: t.source,
      });
    }
  }
  return alerts;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
