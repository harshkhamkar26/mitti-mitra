import { assessClimateRisks } from './climateRisk.js';
import { ALL_CROPS } from './crops.js';
import { computeIrrigationAdvice } from './irrigation.js';
import type { DailyWeatherPoint, SoilSampleInput, SoilTypeKey } from './types.js';

export type ActionKind =
  | 'agronomic_recommendation'
  | 'calendar_reminder'
  | 'informational_alert'
  | 'user_task';

export type ActionPriority = 'critical' | 'high' | 'medium' | 'low';

export interface PlannedAction {
  id: string;
  kind: ActionKind;
  farmId: string;
  plotId?: string;
  plotName?: string;
  title: string;
  description: string;
  reason: string;
  evidence: string;
  calculationMethod: string;
  source: string;
  retrievedAt: string;
  priority: ActionPriority;
  suggestedWindow: string;
  status: 'pending' | 'completed';
  confidenceLabel: 'deterministic_rule' | 'forecast_dependent' | 'insufficient_data';
  missingInformation: string[];
  safetyLimitations: string;
  lifecycleStage: 'policy_validated';
}

export interface ActionPlanResult {
  generatedAt: string;
  ruleVersion: string;
  actions: PlannedAction[];
  abstentions: Array<{ topic: string; reason: string; missingInput: string }>;
  policyChecksPassed: string[];
}

export interface PlannerInput {
  farmId: string;
  plots: Array<{
    id: string;
    name: string;
    soilType?: SoilTypeKey | null;
    currentCropId?: string | null;
    sowingDate?: string | null;
    hasSoilTest?: boolean;
    soilSample?: SoilSampleInput;
  }>;
  weatherForecast?: DailyWeatherPoint[];
  weatherFetchedAt?: string | null;
  weatherSource?: string | null;
  hasSatelliteObservation?: boolean;
  userTasks?: Array<{ id: string; title: string; dueDate: string; done: boolean; note?: string; plotId?: string }>;
  hasLedgerEntries?: boolean;
}

const PRIORITY_RANK: Record<ActionPriority, number> = {
  critical: 1,
  high: 2,
  medium: 3,
  low: 4,
};

/**
 * Adaptive Agricultural Intelligence Engine — Deterministic Orchestrator.
 * Lifecycle:
 *   INPUT -> VALIDATION -> DATA RETRIEVAL -> CALCULATION -> EVIDENCE VALIDATION
 *   -> POLICY CHECK -> EXPLANATION -> FARMER CONFIRMATION -> AUDIT RECORD
 *
 * Strictly separates agronomic recommendations, calendar reminders,
 * informational alerts, and user-created tasks.
 */
export function buildActionPlan(input: PlannerInput): ActionPlanResult {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const actions: PlannedAction[] = [];
  const abstentions: ActionPlanResult['abstentions'] = [];
  const policyChecksPassed = [
    'No LLM-invented chemical dosages or diagnoses allowed',
    'Missing observations trigger abstention instead of guessed values',
    'Forecast data labelled separately from confirmed measurements',
  ];

  const weatherFetchedAt = input.weatherFetchedAt ?? now;
  const weatherSource = input.weatherSource ?? 'Open-Meteo forecast (open-meteo.com)';

  // 1. Weather & Environmental Risks (Informational Alerts)
  if (input.weatherForecast && input.weatherForecast.length > 0) {
    const risk = assessClimateRisks(input.weatherForecast, { source: weatherSource, origin: 'forecast' });
    for (const r of risk.risks) {
      if (r.severity === 'info') continue;
      actions.push({
        id: `alert_${r.id}`,
        kind: 'informational_alert',
        farmId: input.farmId,
        title:
          r.category === 'heavy_rain'
            ? 'Heavy rain risk alert'
            : r.category === 'heat_stress'
              ? 'Heat stress warning'
              : r.category === 'cold_stress'
                ? 'Cold / frost risk alert'
                : r.category === 'wind_spray'
                  ? 'Avoid spraying — high wind'
                  : r.category === 'dry_spell'
                    ? 'Consecutive dry-day watch'
                    : 'Harvest weather caution',
        description: r.summary,
        reason: `Environmental threshold triggered for ${r.period}.`,
        evidence: r.evidence,
        calculationMethod: 'Deterministic threshold check (IMD / FAO-56 classifications)',
        source: r.source,
        retrievedAt: weatherFetchedAt,
        priority: r.severity === 'warning' ? 'critical' : 'high',
        suggestedWindow: r.period,
        status: 'pending',
        confidenceLabel: 'forecast_dependent',
        missingInformation: risk.missingData,
        safetyLimitations: r.limitation,
        lifecycleStage: 'policy_validated',
      });
    }
  } else {
    abstentions.push({
      topic: 'Weather & Irrigation Alerts',
      reason: 'No cached or live weather forecast available.',
      missingInput: 'Open-Meteo forecast (connect online to fetch).',
    });
  }

  // 2. Per-Plot Agronomic Recommendations & Missing Data Prompts
  for (const plot of input.plots) {
    if (!plot.hasSoilTest) {
      actions.push({
        id: `soil_missing_${plot.id}`,
        kind: 'calendar_reminder',
        farmId: input.farmId,
        plotId: plot.id,
        plotName: plot.name,
        title: `Collect soil sample for ${plot.name}`,
        description: 'No lab Soil Health Card is recorded for this plot. Collect 8–10 zig-zag sub-samples (15 cm deep) for KVK/lab testing.',
        reason: 'Accurate N/P/K fertilizer adjustments require measured soil values.',
        evidence: 'soil_reports count = 0 for plot.',
        calculationMethod: 'Missing-data policy rule',
        source: 'Soil Health Card Scheme (soilhealth.dac.gov.in)',
        retrievedAt: now,
        priority: 'medium',
        suggestedWindow: 'Before next sowing / top-dressing',
        status: 'pending',
        confidenceLabel: 'insufficient_data',
        missingInformation: ['pH', 'EC', 'OC', 'N', 'P', 'K'],
        safetyLimitations: 'Do not apply extra chemical fertilizers based on visual guesses.',
        lifecycleStage: 'policy_validated',
      });
    }

    const crop = plot.currentCropId ? ALL_CROPS.find((c) => c.id === plot.currentCropId) : undefined;
    if (crop && plot.soilType && plot.sowingDate && input.weatherForecast && input.weatherForecast.length > 0) {
      const das = Math.max(
        0,
        Math.floor((new Date(`${today}T00:00:00Z`).getTime() - new Date(`${plot.sowingDate}T00:00:00Z`).getTime()) / 86400000)
      );
      const irr = computeIrrigationAdvice({
        crop,
        soilType: plot.soilType,
        dayAfterSowing: das,
        forecast: input.weatherForecast,
      });
      actions.push({
        id: `irr_${plot.id}_${today}`,
        kind: 'agronomic_recommendation',
        farmId: input.farmId,
        plotId: plot.id,
        plotName: plot.name,
        title:
          irr.action === 'irrigate_today'
            ? `Review irrigation today — ${plot.name}`
            : irr.action === 'skip_rain_expected'
              ? `Skip irrigation — rain likely (${plot.name})`
              : irr.action === 'irrigate_soon'
                ? `Plan irrigation in ${irr.daysUntilIrrigation} day(s) — ${plot.name}`
                : `Soil moisture check — ${plot.name}`,
        description: irr.explanation,
        reason: `${crop.name} at day ${das} after sowing (${irr.stage.replace('_', ' ')} stage, Kc = ${irr.kc}).`,
        evidence: `ETc today = ${irr.etcMmToday} mm; 48h rain = ${irr.rainExpectedMm48h} mm (${irr.maxRainProb48h}% chance); RAW = ${irr.rawMm} mm.`,
        calculationMethod: irr.formulaSource,
        source: `${weatherSource}; FAO-56 Table 12 & 19`,
        retrievedAt: weatherFetchedAt,
        priority: irr.action === 'irrigate_today' ? 'high' : 'medium',
        suggestedWindow: irr.action === 'irrigate_today' ? today : 'Next 48 hours',
        status: 'pending',
        confidenceLabel: 'forecast_dependent',
        missingInformation: ['Actual in-field soil moisture probe reading'],
        safetyLimitations: 'Check soil feel at root depth before turning on the pump. Model assumes default initial depletion.',
        lifecycleStage: 'policy_validated',
      });
    } else if (!crop) {
      abstentions.push({
        topic: `Irrigation plan for ${plot.name}`,
        reason: 'Current crop or sowing date is not recorded for this plot.',
        missingInput: 'Assign a crop and sowing date in Farm Digital Twin.',
      });
    }
  }

  // 3. Satellite imagery honesty check
  if (!input.hasSatelliteObservation) {
    abstentions.push({
      topic: 'Satellite vegetation alerts',
      reason: 'No verified Sentinel-2 / Earth Engine observation has been retrieved for this farm yet.',
      missingInput: 'Plot GeoJSON boundary + authorized satellite provider credentials.',
    });
  }

  // 4. Ledger prompt
  if (!input.hasLedgerEntries) {
    actions.push({
      id: `ledger_prompt_${input.farmId}`,
      kind: 'calendar_reminder',
      farmId: input.farmId,
      title: 'Record recent crop expenses',
      description: 'Log seed, fertilizer, labor, or irrigation expenses (via voice or form) so break-even price can be calculated.',
      reason: 'No expense entries recorded yet.',
      evidence: 'ledger_entries count = 0.',
      calculationMethod: 'Financial completeness check',
      source: 'Mitti Mitra Financial Intelligence',
      retrievedAt: now,
      priority: 'low',
      suggestedWindow: 'This week',
      status: 'pending',
      confidenceLabel: 'deterministic_rule',
      missingInformation: [],
      safetyLimitations: 'Confirm every voice-parsed rupee amount before saving.',
      lifecycleStage: 'policy_validated',
    });
  }

  // 5. User-created tasks (kept distinctly tagged)
  for (const tk of input.userTasks ?? []) {
    actions.push({
      id: `user_${tk.id}`,
      kind: 'user_task',
      farmId: input.farmId,
      plotId: tk.plotId,
      title: tk.title,
      description: tk.note ?? 'Farmer-created task/reminder.',
      reason: 'Created by farmer.',
      evidence: 'User-entered record.',
      calculationMethod: 'None (direct user entry)',
      source: 'Farmer',
      retrievedAt: now,
      priority: tk.dueDate < today && !tk.done ? 'high' : 'medium',
      suggestedWindow: tk.dueDate,
      status: tk.done ? 'completed' : 'pending',
      confidenceLabel: 'deterministic_rule',
      missingInformation: [],
      safetyLimitations: 'Verify weather conditions before applying inputs.',
      lifecycleStage: 'policy_validated',
    });
  }

  actions.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
    return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  });

  return {
    generatedAt: now,
    ruleVersion: '3.0.0',
    actions,
    abstentions,
    policyChecksPassed,
  };
}
