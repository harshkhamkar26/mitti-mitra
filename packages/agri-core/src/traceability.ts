export interface PrivateLotRecord {
  lotCode: string;
  farmId: string;
  farmerName?: string;
  farmerPhone?: string;
  exactGpsLat?: number;
  exactGpsLon?: number;
  totalSaleInr?: number;
  regionLabel: string; // State / district only
  cropName: string;
  variety: string;
  sowingDate: string;
  harvestDate: string;
  quantityQtl: number;
  events: Array<{
    date: string;
    stage: string;
    description: string;
  }>;
}

export interface PublicTraceabilityView {
  lotCode: string;
  regionLabel: string;
  cropName: string;
  variety: string;
  sowingDate: string;
  harvestDate: string;
  quantityQtl: number;
  events: Array<{ date: string; stage: string; description: string }>;
  certificationDisclaimer: string;
  privacyNotice: string;
}

/**
 * Produces a strictly sanitized public provenance record for QR codes.
 * Guarantees farmer name, phone, exact GPS coordinates, and financials NEVER leak.
 */
export function buildPublicTraceabilityView(lot: PrivateLotRecord): PublicTraceabilityView {
  return {
    lotCode: lot.lotCode,
    regionLabel: lot.regionLabel,
    cropName: lot.cropName,
    variety: lot.variety || 'Not specified',
    sowingDate: lot.sowingDate,
    harvestDate: lot.harvestDate,
    quantityQtl: lot.quantityQtl,
    events: lot.events.map((e) => ({
      date: e.date,
      stage: e.stage,
      description: e.description,
    })),
    certificationDisclaimer:
      'Self-recorded farm provenance only. Does not imply organic, pesticide-free, or government food-safety certification.',
    privacyNotice:
      'Personal contact details, exact field GPS coordinates, and financial records are intentionally excluded.',
  };
}

export function generateLotCode(cropName: string, harvestDate: string, seed: string): string {
  const prefix = cropName.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'LOT';
  const datePart = harvestDate.replace(/-/g, '').slice(2, 8) || '000000';
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const suffix = hash.toString(36).toUpperCase().slice(0, 4).padStart(4, '0');
  return `MM-${prefix}-${datePart}-${suffix}`;
}
