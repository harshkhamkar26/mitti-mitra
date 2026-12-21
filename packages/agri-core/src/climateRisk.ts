import soilWaterData from '../../../reference-data/soil-water-fao56.json' with { type: 'json' };
import type { DailyWeatherPoint } from './types.js';

export type WeatherDataOrigin =
  | 'observed'
  | 'forecast'
  | 'model_derived'
  | 'historical'
  | 'user_entered';

export interface EnvironmentalRiskItem {
  id: string;
  category:
    | 'heavy_rain'
    | 'dry_spell'
    | 'heat_stress'
    | 'cold_stress'
    | 'wind_spray'
    | 'sowing_window'
    | 'harvest_weather';
  severity: 'info' | 'caution' | 'warning';
  origin: WeatherDataOrigin;
  period: string;
  summary: string;
  evidence: string;
  source: string;
  limitation: string;
}

export interface ClimateRiskAssessment {
  consecutiveDryDays: number;
  totalRain7dMm: number;
  maxTemp7dC: number | null;
  minTemp7dC: number | null;
  avgEt0Mm: number | null;
  sowingWindowStatus: 'favorable' | 'caution' | 'unfavorable' | 'insufficient_data';
  harvestWindowStatus: 'favorable' | 'caution' | 'unfavorable' | 'insufficient_data';
  risks: EnvironmentalRiskItem[];
  source: string;
  origin: WeatherDataOrigin;
  missingData: string[];
}

/**
 * Deterministic hyperlocal environmental risk engine.
 * Explicitly separates forecast vs observed vs missing measurements.
 */
export function assessClimateRisks(
  forecast: DailyWeatherPoint[],
  options: {
    source?: string;
    origin?: WeatherDataOrigin;
    hasObservedSoilMoisture?: boolean;
  } = {}
): ClimateRiskAssessment {
  const source = options.source ?? 'Open-Meteo forecast (open-meteo.com)';
  const origin: WeatherDataOrigin = options.origin ?? 'forecast';
  const missingData: string[] = [];

  if (!options.hasObservedSoilMoisture) {
    missingData.push('On-field soil moisture sensor reading is not available.');
  }
  missingData.push('Historical multi-year rainfall anomaly baseline is not configured.');

  if (!forecast || forecast.length === 0) {
    return {
      consecutiveDryDays: 0,
      totalRain7dMm: 0,
      maxTemp7dC: null,
      minTemp7dC: null,
      avgEt0Mm: null,
      sowingWindowStatus: 'insufficient_data',
      harvestWindowStatus: 'insufficient_data',
      risks: [],
      source,
      origin,
      missingData: ['No weather forecast data available.', ...missingData],
    };
  }

  const t = soilWaterData.weatherAlerts;
  const risks: EnvironmentalRiskItem[] = [];

  let consecutiveDryDays = 0;
  let runningDry = 0;
  let totalRain7dMm = 0;
  let maxTemp7dC = -Infinity;
  let minTemp7dC = Infinity;
  let et0Sum = 0;
  let et0Count = 0;

  for (const day of forecast) {
    totalRain7dMm += day.precipMm || 0;
    if (day.tempMaxC > maxTemp7dC) maxTemp7dC = day.tempMaxC;
    if (day.tempMinC < minTemp7dC) minTemp7dC = day.tempMinC;
    if (Number.isFinite(day.et0Mm)) {
      et0Sum += day.et0Mm;
      et0Count++;
    }

    // IMD rainy day threshold is >= 2.5 mm/24h
    if ((day.precipMm || 0) < 2.5) {
      runningDry++;
      if (runningDry > consecutiveDryDays) consecutiveDryDays = runningDry;
    } else {
      runningDry = 0;
    }

    if (day.precipMm >= t.rainHeavyMm24h) {
      risks.push({
        id: `rain_${day.date}`,
        category: 'heavy_rain',
        severity: day.precipMm >= t.rainVeryHeavyMm24h ? 'warning' : 'caution',
        origin,
        period: day.date,
        summary: `Heavy rain forecast (${round1(day.precipMm)} mm). Clear field drainage and pause fertilizer/spraying.`,
        evidence: `Forecast precipitation = ${day.precipMm} mm >= IMD heavy rain threshold (${t.rainHeavyMm24h} mm/24h).`,
        source: `${source}; ${t.source}`,
        limitation: 'Forecast rainfall can shift locally; verify sky/radar conditions before field work.',
      });
    }

    if (day.tempMaxC >= t.heatPlainsTempC) {
      risks.push({
        id: `heat_${day.date}`,
        category: 'heat_stress',
        severity: day.tempMaxC >= t.heatSevereAbsoluteC ? 'warning' : 'caution',
        origin,
        period: day.date,
        summary: `High heat forecast (${day.tempMaxC}°C). Avoid midday field work and watch young crops for wilt.`,
        evidence: `Forecast Tmax = ${day.tempMaxC}°C >= IMD plains heat threshold (${t.heatPlainsTempC}°C).`,
        source: `${source}; ${t.source}`,
        limitation: 'Regional IMD heat-wave declarations require station departure criteria over 2 consecutive days.',
      });
    }

    if (day.tempMinC <= t.frostRiskMinTempC) {
      risks.push({
        id: `cold_${day.date}`,
        category: 'cold_stress',
        severity: 'caution',
        origin,
        period: day.date,
        summary: `Low night temperature (${day.tempMinC}°C). Sensitive vegetables may face cold stress.`,
        evidence: `Forecast Tmin = ${day.tempMinC}°C <= ${t.frostRiskMinTempC}°C threshold.`,
        source: `${source}; ${t.source}`,
        limitation: 'Local micro-climate valleys can be colder than grid forecast.',
      });
    }

    if (day.windMaxKmh >= t.highWindSprayCutoffKmh) {
      risks.push({
        id: `wind_${day.date}`,
        category: 'wind_spray',
        severity: 'caution',
        origin,
        period: day.date,
        summary: `Strong wind (${day.windMaxKmh} km/h). Avoid spraying to prevent chemical drift.`,
        evidence: `Forecast max wind = ${day.windMaxKmh} km/h >= ${t.highWindSprayCutoffKmh} km/h cutoff.`,
        source,
        limitation: 'Early morning/evening gusts may be calmer than daily peak wind.',
      });
    }
  }

  if (consecutiveDryDays >= 5) {
    risks.push({
      id: 'dry_spell_7d',
      category: 'dry_spell',
      severity: consecutiveDryDays >= 7 ? 'warning' : 'caution',
      origin,
      period: `${forecast[0].date} to ${forecast[forecast.length - 1].date}`,
      summary: `${consecutiveDryDays} consecutive dry days forecast (<2.5 mm/day). Review irrigation schedule.`,
      evidence: `Consecutive days below IMD rainy-day threshold (2.5 mm) = ${consecutiveDryDays}.`,
      source: `${source}; ${t.source}`,
      limitation: 'Does not measure actual stored soil moisture — inspect soil at root depth.',
    });
  }

  const next3Rain = forecast.slice(0, 3).reduce((s, d) => s + (d.precipMm || 0), 0);
  const sowingWindowStatus: ClimateRiskAssessment['sowingWindowStatus'] =
    next3Rain >= t.rainHeavyMm24h
      ? 'unfavorable'
      : maxTemp7dC >= t.heatPlainsTempC
        ? 'caution'
        : 'favorable';

  const harvestWindowStatus: ClimateRiskAssessment['harvestWindowStatus'] =
    next3Rain >= 15 ? 'unfavorable' : next3Rain >= 5 ? 'caution' : 'favorable';

  risks.push({
    id: 'window_harvest',
    category: 'harvest_weather',
    severity: harvestWindowStatus === 'unfavorable' ? 'warning' : harvestWindowStatus === 'caution' ? 'caution' : 'info',
    origin,
    period: 'Next 3 days',
    summary:
      harvestWindowStatus === 'favorable'
        ? `Dry harvest window likely (~${round1(next3Rain)} mm rain over 3 days).`
        : `Rain risk for harvesting/drying (~${round1(next3Rain)} mm over 3 days).`,
    evidence: `3-day cumulative forecast rainfall = ${round1(next3Rain)} mm.`,
    source,
    limitation: 'Forecast guidance only; protect harvested grain from sudden showers.',
  });

  return {
    consecutiveDryDays,
    totalRain7dMm: round1(totalRain7dMm),
    maxTemp7dC: Number.isFinite(maxTemp7dC) ? round1(maxTemp7dC) : null,
    minTemp7dC: Number.isFinite(minTemp7dC) ? round1(minTemp7dC) : null,
    avgEt0Mm: et0Count > 0 ? round1(et0Sum / et0Count) : null,
    sowingWindowStatus,
    harvestWindowStatus,
    risks,
    source,
    origin,
    missingData,
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
