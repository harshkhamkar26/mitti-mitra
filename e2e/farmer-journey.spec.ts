/**
 * Playwright E2E journey outline for Mitti Mitra v3.
 * Run with: npx playwright test (requires @playwright/test installed in CI or local dev).
 */
export const FARMER_JOURNEY_STEPS = [
  '1. Open / — verify language picker renders Marathi, Hindi, English in native scripts',
  '2. Select English -> Continue without account -> Accept consent -> Save 2-acre Pune farm',
  '3. Open /digital-twin -> Load 2-Plot Demo -> verify DEMO DATA badge & GeoJSON SVG polygons',
  '4. Open /planner -> verify separated actions and explicit Satellite abstention',
  '5. Open /baburao -> tap Marathi voice example -> verify ₹850 / 2 guntha / fertilizer confirmation -> save',
  '6. Open /finance -> verify actual expense updates from saved voice transaction',
  '7. Open /market -> verify buyer offer net realization vs official PIB MSP & scheme checklist',
  '8. Open /traceability -> create lot -> open /lot/:lotCode -> verify zero PII/phone/GPS leaked',
  '9. Go offline -> reload -> confirm IndexedDB farm, plots, tasks, and ledger persist',
];
