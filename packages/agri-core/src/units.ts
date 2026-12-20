import landUnitsData from '../../../reference-data/land-units.json' with { type: 'json' };
import type { BighaStateKey, LandUnit } from './types.js';

export interface ConversionResult {
  ok: true;
  inputValue: number;
  inputUnit: LandUnit;
  acres: number;
  hectares: number;
  gunthas: number;
  sqMeters: number;
  factorSource: string;
  note?: string;
}

export interface ConversionError {
  ok: false;
  reason: 'invalid_value' | 'bigha_state_required' | 'bigha_not_used_in_state';
  message: string;
}

export const BIGHA_STATES = Object.entries(landUnitsData.stateBighaToAcres).map(
  ([key, val]) => ({
    key: key as BighaStateKey,
    state: val.state,
    variant: val.variant,
    acresPerBigha: val.acresPerBigha,
    note: val.note,
    sourceUrl: val.sourceUrl,
  })
);

export function convertLandArea(
  value: number,
  unit: LandUnit,
  bighaState?: BighaStateKey
): ConversionResult | ConversionError {
  if (!Number.isFinite(value) || value <= 0) {
    return {
      ok: false,
      reason: 'invalid_value',
      message: 'Land size must be a positive number.',
    };
  }

  let acres: number;
  let factorSource: string;
  let note: string | undefined;

  if (unit === 'acre') {
    acres = value;
    factorSource = landUnitsData.standardUnits.acre.source;
  } else if (unit === 'guntha') {
    acres = value * landUnitsData.standardUnits.guntha.acres;
    factorSource = landUnitsData.standardUnits.guntha.source;
  } else if (unit === 'hectare') {
    acres = value * landUnitsData.standardUnits.hectare.acres;
    factorSource = landUnitsData.standardUnits.hectare.source;
  } else {
    if (!bighaState) {
      return {
        ok: false,
        reason: 'bigha_state_required',
        message: 'Bigha size differs by state. Please select the state before converting.',
      };
    }
    const entry = landUnitsData.stateBighaToAcres[bighaState];
    if (!entry || entry.acresPerBigha === null) {
      return {
        ok: false,
        reason: 'bigha_not_used_in_state',
        message:
          entry?.note ??
          'Bigha is not a standard revenue unit for the selected state. Use Acre or Guntha.',
      };
    }
    acres = value * entry.acresPerBigha;
    factorSource = `${entry.state} — ${entry.variant} (${entry.sourceUrl})`;
    note = entry.note;
  }

  const hectares = acres * landUnitsData.standardUnits.acre.hectares;
  const gunthas = acres * landUnitsData.standardUnits.acre.gunthas;
  const sqMeters = acres * landUnitsData.standardUnits.acre.sqMeters;

  return {
    ok: true,
    inputValue: value,
    inputUnit: unit,
    acres: round4(acres),
    hectares: round4(hectares),
    gunthas: round2(gunthas),
    sqMeters: Math.round(sqMeters),
    factorSource,
    note,
  };
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
