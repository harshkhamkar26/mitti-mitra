# Mitti Mitra v2 — Milestone Progress Log

| Gate | Slice | Status | Evidence |
|---|---|---|---|
| **G0** | Baseline and safety | Passed | Baseline commit `a13193e`. Legacy `project/` removed after asset port. `1.html` absent & secret scan 0 hits. `scripts/secret-scan.mjs` + `.gitleaks.toml` + CI workflow added. `apps/web/dist` serves cleanly on preview (HTTP 200 for `/`, `/sw.js`, `/manifest.webmanifest`, assets). |
| **G1** | Foundations | Passed | Sampled brand design tokens, system + Devanagari font stack, `en`/`hi`/`mr` i18n (+6 scaffolded), bottom nav, offline indicator, Workbox PWA (40 precached assets, initial JS **124.6 KB gzip** < 200 KB budget). |
| **G2** | Accounts and farm | Passed | Language-first onboarding, guest mode (IndexedDB), passwordless Phone + OTP API (rate-limited, httpOnly refresh cookie, dev-console mode), consent step, state-specific land unit conversions, JSON export & full local data erase. |
| **G3** | Soil | Passed | "No soil test" guide & coarse estimate first, 12-param SHC manual entry, upload with magic-byte validation + mandatory side-by-side confirm view, provenance tags, accessible SVG traffic-light bars, printable PDF view, history. |
| **G4** | Crop recommendation | Passed | Deterministic `agri-core` weighted suitability scoring with cited FAO-56 / MPKV-PDKV data, factor breakdown, honest missing-data confidence lowering. |
| **G5** | Weather and irrigation | Passed | Live Open-Meteo adapter with cache & age timestamp, offline fallback, FAO-56 daily water balance (`ETc = ET0 × Kc`, TAW/RAW), IMD alerts. |
| **G6** | Fertilizer, calendar, tasks | Passed | Sourced MPKV/PDKV RDF rules + organic options, honest unavailable state for unsourced crops/regions, crop calendar → offline dated Tasks, voice ledger parser (English & Devanagari digits) + CSV export. |
| **G7** | Baburao | Passed | Server-side Gemini adapter + RAG corpus (`rag-corpus.json`), daily token cap, prompt-injection delimiter, voice STT/TTS with graceful missing-voice notices, `eval:baburao` **30/30 passed** (eval set `unreviewed`). |
| **G8** | Pest triage, market, schemes | Passed | 3-photo capture with honest unavailable state, symptom checklist & KVK escalation notes export, live Agmarknet adapter (honest `not_configured`), verified PIB MSP table, PM-KISAN / PMFBY / SHC scheme finder. |
| **G9** | Hardening | Passed with documented follow-ups | 24/24 Vitest tests green, lint 0 errors, typecheck 0 errors, compiled API & Web smoke tests HTTP 200, full docs suite complete. Remaining real-world follow-ups: upgrade `i18next`/`react-router-dom`/`zod` majors to clear `npm audit`, run Playwright E2E + Lighthouse on mobile Chrome, agronomist/native-speaker/DPDP reviews, field tests with 5–10 farmers. |
