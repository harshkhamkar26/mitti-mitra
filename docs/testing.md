# Testing Strategy — Mitti Mitra v3

- **Unit tests (`packages/agri-core/src/*.test.ts`):** 28 deterministic tests covering land unit conversions, SHC ratings, crop suitability, FAO-56 water balance, IMD alerts, fertilizer arithmetic, Marathi/Hindi/English voice transaction parsing, climate risk dry-spell engine, financial breakdowns & net realization, action planner abstentions, PII-stripped traceability, and sync conflict detection.
- **API integration tests (`apps/api/src/api.test.ts`):** 7 tests covering production `MOCK_PROVIDERS` block, honest `not_configured` states, magic-byte upload rejection, OTP rate limits, Baburao RAG fallback, v3 satellite honesty, and idempotent sync deduplication.
- **Retrieval evaluation (`npm run eval:baburao`):** 30-question multi-language eval (status: `unreviewed`, 30/30 passing).
- **Bundle budget (`npm run check:bundle`):** Enforces ≤ 200 KB gzip initial JS in CI.
- **Pending automated tooling:** Playwright E2E browser suite & mobile Lighthouse CI run (documented as next milestone).
