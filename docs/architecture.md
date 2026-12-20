# Architecture — Mitti Mitra v2

## Monorepo Layout
- `packages/agri-core`: Pure deterministic TypeScript engine (zero network, zero LLM). Shared by both `apps/web` and `apps/api`.
- `apps/web`: React 18 + Vite 5 + TypeScript + Tailwind 3 + `vite-plugin-pwa` (Workbox) + Dexie (IndexedDB) + `react-i18next` + `react-router-dom`.
- `apps/api`: Fastify 5 + TypeScript + `zod` validation + server-side provider adapter layer.
- `reference-data/`: Versioned JSON tables with source URL, retrieval date, and `reviewStatus`.

## Division of Labour
1. **Deterministic code (`agri-core`) computes every number**: area conversions, SHC soil ratings, crop suitability scores, FAO-56 water balance (`ETc = ET0 × Kc`), IMD weather alerts, fertilizer kg/acre math, crop calendar dates, and ledger parsing.
2. **External adapters (`apps/api/src/providers/`)** wrap every third-party integration (`WeatherProvider`, `LlmProvider`, `MandiProvider`, `OcrProvider`, `SpeechProvider`, `PestInferenceProvider`, `SmsProvider`) and expose explicit `not_configured` status rather than fabricated data.
3. **LLM (Baburao)** only explains, summarizes, and guides using retrieved verified sources and deterministic outputs. API keys stay strictly on the server.
4. **Offline-first storage (Dexie)** keeps the farmer's farm, fields, confirmed soil reports, cached weather (with exact age timestamp), crop calendar tasks, ledger entries, chat history, and offline sync queue readable in airplane mode.
