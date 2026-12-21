import { generateLotCode } from '@mitti-mitra/agri-core';
import { db } from './db';

/**
 * Isolated Hackathon Demo Scenario (2-Plot Maharashtra Farm).
 * EVERY record created here carries `isDemo: true` and is clearly badged "DEMO DATA".
 * Can be cleared cleanly anytime without touching real farmer records.
 */
export async function loadIsolatedDemoScenario() {
  const now = new Date().toISOString();
  const farm = await db.farms.toCollection().first();
  const farmId = farm?.id ?? 'demo_farm_mh';

  if (!farm) {
    await db.farms.put({
      id: farmId,
      name: 'DEMO — Patil Family Farm',
      state: 'Maharashtra',
      district: 'Pune',
      village: 'Baramati (DEMO)',
      latitude: 18.15,
      longitude: 74.58,
      ownershipStatus: 'owner_operated',
      updatedAt: now,
    });
  }

  const northPoly = JSON.stringify({
    type: 'Polygon',
    coordinates: [
      [
        [74.578, 18.150],
        [74.5795, 18.150],
        [74.5795, 18.1512],
        [74.578, 18.1512],
        [74.578, 18.150],
      ],
    ],
  });
  const southPoly = JSON.stringify({
    type: 'Polygon',
    coordinates: [
      [
        [74.578, 18.1486],
        [74.5792, 18.1486],
        [74.5792, 18.1497],
        [74.578, 18.1497],
        [74.578, 18.1486],
      ],
    ],
  });

  await db.fields.bulkPut([
    {
      id: 'demo_plot_north',
      farmId,
      name: 'North Plot (DEMO)',
      areaValue: 1.5,
      areaUnit: 'acre',
      areaAcres: 1.5,
      soilType: 'clay_loam',
      waterAvailability: 'medium',
      irrigationSource: 'Well / Drip',
      currentCropId: 'wheat',
      variety: 'HD-2967 (demo)',
      sowingDate: '2026-11-10',
      geoJsonPolygon: northPoly,
      latitude: 18.1506,
      longitude: 74.5787,
      isDemo: true,
      updatedAt: now,
    },
    {
      id: 'demo_plot_south',
      farmId,
      name: 'South Plot (DEMO)',
      areaValue: 20,
      areaUnit: 'guntha',
      areaAcres: 0.5,
      soilType: 'clay',
      waterAvailability: 'low',
      irrigationSource: 'Rainfed',
      currentCropId: 'gram',
      variety: 'Jaki-9218 (demo)',
      sowingDate: '2026-11-01',
      geoJsonPolygon: southPoly,
      latitude: 18.1491,
      longitude: 74.5786,
      isDemo: true,
      updatedAt: now,
    },
  ]);

  await db.soilReports.put({
    id: 'demo_soil_north',
    fieldId: 'demo_plot_north',
    sourceKind: 'manual',
    createdAt: now,
    isDemo: true,
    sample: {
      ph: { value: 7.2, provenance: 'estimated' },
      ec: { value: 0.45, provenance: 'estimated' },
      oc: { value: 0.48, provenance: 'estimated' },
      n: { value: 245, provenance: 'estimated' },
      p: { value: 14, provenance: 'estimated' },
      k: { value: 290, provenance: 'estimated' },
    },
  });

  await db.activities.bulkPut([
    {
      id: 'demo_act_1',
      fieldId: 'demo_plot_north',
      activityType: 'sowing',
      title: '[DEMO] Wheat sowing completed',
      details: 'Illustrative demo record for hackathon walkthrough.',
      occurredOn: '2026-11-10',
      createdAt: now,
      isDemo: true,
    },
    {
      id: 'demo_act_2',
      fieldId: 'demo_plot_south',
      activityType: 'sowing',
      title: '[DEMO] Gram sowing completed',
      details: 'Illustrative demo record for hackathon walkthrough.',
      occurredOn: '2026-11-01',
      createdAt: now,
      isDemo: true,
    },
  ]);

  await db.ledger.bulkPut([
    {
      id: 'demo_led_1',
      fieldId: 'demo_plot_north',
      cropId: 'wheat',
      type: 'expense',
      category: 'seed',
      amountInr: 3200,
      note: '[DEMO] Wheat seed (illustrative)',
      occurredOn: '2026-11-08',
      isDemo: true,
    },
    {
      id: 'demo_led_2',
      fieldId: 'demo_plot_north',
      cropId: 'wheat',
      type: 'expense',
      category: 'fertilizer',
      amountInr: 1850,
      note: '[DEMO] Basal fertilizer (illustrative)',
      occurredOn: '2026-11-10',
      isDemo: true,
    },
  ]);

  await db.buyerOffers.put({
    id: 'demo_offer_1',
    commodity: 'Wheat',
    buyerLabel: 'Local Trader (DEMO)',
    offeredPricePerQtl: 2700,
    quantityQtl: 12,
    transportCostInr: 1200,
    handlingCostInr: 300,
    offeredOn: now.slice(0, 10),
    isDemo: true,
  });

  const code = generateLotCode('Wheat', '2026-12-20', 'demo-north');
  await db.produceLots.put({
    id: 'demo_lot_1',
    lotCode: code,
    farmId,
    fieldId: 'demo_plot_north',
    regionLabel: 'Pune District, Maharashtra (DEMO)',
    cropName: 'Wheat',
    variety: 'HD-2967 (demo)',
    sowingDate: '2026-11-10',
    harvestDate: '2027-03-10',
    quantityQtl: 12,
    events: [{ date: '2026-11-10', stage: 'Sowing', description: 'DEMO sowing record' }],
    createdAt: now,
    isDemo: true,
  });

  await db.auditEvents.put({
    id: `aud_demo_${Date.now()}`,
    entityType: 'demo',
    entityId: farmId,
    action: 'load_demo',
    summary: 'Loaded visibly labelled DEMO DATA 2-plot Maharashtra scenario.',
    createdAt: now,
  });
}

export async function clearDemoScenario() {
  const demoFields = await db.fields.filter((f) => Boolean(f.isDemo)).primaryKeys();
  const demoSoil = await db.soilReports.filter((f) => Boolean(f.isDemo)).primaryKeys();
  const demoActs = await db.activities.filter((f) => Boolean(f.isDemo)).primaryKeys();
  const demoLed = await db.ledger.filter((f) => Boolean(f.isDemo)).primaryKeys();
  const demoOffers = await db.buyerOffers.filter((f) => Boolean(f.isDemo)).primaryKeys();
  const demoLots = await db.produceLots.filter((f) => Boolean(f.isDemo)).primaryKeys();
  await Promise.all([
    db.fields.bulkDelete(demoFields),
    db.soilReports.bulkDelete(demoSoil),
    db.activities.bulkDelete(demoActs),
    db.ledger.bulkDelete(demoLed),
    db.buyerOffers.bulkDelete(demoOffers),
    db.produceLots.bulkDelete(demoLots),
  ]);
}
