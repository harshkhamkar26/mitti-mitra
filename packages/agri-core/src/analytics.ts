import { rateSoilParameter, SOIL_PARAMETER_KEYS } from './soil.js';
import type { BandStatus, SoilParameterKey, SoilSampleInput } from './types.js';

export interface SoilComparisonRow {
  parameter: SoilParameterKey;
  label: string;
  unit: string;
  previousValue: number | null;
  currentValue: number | null;
  delta: number | null;
  previousStatus: BandStatus | 'not_available';
  currentStatus: BandStatus | 'not_available';
  direction: 'up' | 'down' | 'unchanged' | 'unavailable';
}

export function compareSoilReports(
  previousSample: SoilSampleInput,
  currentSample: SoilSampleInput
): SoilComparisonRow[] {
  return SOIL_PARAMETER_KEYS.map((parameter) => {
    const prev = rateSoilParameter(
      parameter,
      previousSample[parameter]?.value ?? null,
      previousSample[parameter]?.provenance ?? 'not_available'
    );
    const curr = rateSoilParameter(
      parameter,
      currentSample[parameter]?.value ?? null,
      currentSample[parameter]?.provenance ?? 'not_available'
    );

    let delta: number | null = null;
    let direction: SoilComparisonRow['direction'] = 'unavailable';
    if (prev.value !== null && curr.value !== null) {
      delta = Math.round((curr.value - prev.value) * 100) / 100;
      direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'unchanged';
    }

    return {
      parameter,
      label: curr.label,
      unit: curr.unit,
      previousValue: prev.value,
      currentValue: curr.value,
      delta,
      previousStatus: prev.status,
      currentStatus: curr.status,
      direction,
    };
  });
}

export interface PerAcreProfitSummary {
  totalExpenseInr: number;
  totalIncomeInr: number;
  netProfitInr: number;
  acres: number;
  expensePerAcreInr: number;
  incomePerAcreInr: number;
  netProfitPerAcreInr: number;
  breakEvenQuintalsTotal: number | null;
  breakEvenQuintalsPerAcre: number | null;
}

export function computePerAcreProfit(
  entries: Array<{ type: 'expense' | 'income'; amountInr: number }>,
  acres: number,
  mspPerQuintalInr?: number | null
): PerAcreProfitSummary {
  const safeAcres = Number.isFinite(acres) && acres > 0 ? acres : 1;
  const totalExpenseInr = entries
    .filter((e) => e.type === 'expense')
    .reduce((s, e) => s + (Number.isFinite(e.amountInr) ? e.amountInr : 0), 0);
  const totalIncomeInr = entries
    .filter((e) => e.type === 'income')
    .reduce((s, e) => s + (Number.isFinite(e.amountInr) ? e.amountInr : 0), 0);
  const netProfitInr = totalIncomeInr - totalExpenseInr;

  const hasMsp = typeof mspPerQuintalInr === 'number' && Number.isFinite(mspPerQuintalInr) && mspPerQuintalInr > 0;
  const breakEvenQuintalsTotal = hasMsp
    ? Math.round((totalExpenseInr / mspPerQuintalInr!) * 100) / 100
    : null;
  const breakEvenQuintalsPerAcre =
    breakEvenQuintalsTotal !== null
      ? Math.round((breakEvenQuintalsTotal / safeAcres) * 100) / 100
      : null;

  return {
    totalExpenseInr: Math.round(totalExpenseInr * 100) / 100,
    totalIncomeInr: Math.round(totalIncomeInr * 100) / 100,
    netProfitInr: Math.round(netProfitInr * 100) / 100,
    acres: safeAcres,
    expensePerAcreInr: Math.round((totalExpenseInr / safeAcres) * 100) / 100,
    incomePerAcreInr: Math.round((totalIncomeInr / safeAcres) * 100) / 100,
    netProfitPerAcreInr: Math.round((netProfitInr / safeAcres) * 100) / 100,
    breakEvenQuintalsTotal,
    breakEvenQuintalsPerAcre,
  };
}
