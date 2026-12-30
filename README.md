# Mitti Mitra — Soil Friend (v3)

> **Your Farm. Your Data. Your Decisions.**  
> **Core rule:** Mitti Mitra never shows a number, diagnosis, price, weather reading, satellite score, or recommendation that it did not actually compute or fetch. Unavailable information is clearly labelled.

Mitti Mitra v3 upgrades the offline-first PWA into **six interconnected intelligence systems**: Farm (Digital Twin + Action Planner + Recovery/Vault), Environmental (Climate Risk + Open-Meteo + Satellite interface), Agronomic (Soil + Crops + Fertilizer + Pest Triage), Financial & Market (Ledger + Financial Intelligence + Buyer Net Realization vs MSP + Land Converter), AI (Baburao Voice Intelligence 2.0 + local RAG), and Community/Traceability (FPO Workspace + PII-stripped Produce Lots + KVK Directory + Real Impact Metrics).

## Feature Status Table

Every feature uses exactly one of: **Working**, **Working with local/reference data**, **Needs credentials**, **In progress**, **Not started**.

| Feature | Status | Details / Credentials needed |
|---|---|---|
| Language-first onboarding (mr, hi, en live) | Working | Native script picker; other 6 Indic scripts scaffolded (see `TRANSLATION_REVIEW.md`) |
| Guest mode (device-only IndexedDB) | Working | Full offline persistence with export & erase |
| Phone + OTP authentication | Needs credentials | Works in dev console mode (`devMode: true`); production requires `SMS_PROVIDER` + `SMS_API_KEY` |
| Land unit converter (acre, guntha, ha, state-specific bigha) | Working with local/reference data | Cited in `reference-data/land-units.json` (`needs_agronomist_review`) |
| Soil Health Card 12-parameter rating + traffic-light bars | Working with local/reference data | ICAR-IISS / SHC thresholds in `reference-data/soil-bands.json` (`needs_agronomist_review`) |
| "No soil test" guide & coarse visual estimate | Working | Never invents numeric N/P/K/pH values |
| Soil report photo/PDF upload & mandatory confirm screen | Working | Magic-byte validation + local storage outside web root |
| Soil report OCR auto-extraction | Needs credentials | Requires `OCR_PROVIDER` + `OCR_API_KEY`; falls back cleanly to manual confirm |
| Crop recommendation engine (rule-based) | Working with local/reference data | FAO-56 & MPKV/PDKV rules in `reference-data/crops.json` (`needs_agronomist_review`) |
| Live weather forecast (Open-Meteo) | Working | No API key required; caches offline with exact timestamp |
| FAO-56 daily water balance & IMD alerts | Working with local/reference data | `ETc = ET0 × Kc`, TAW/RAW (`needs_agronomist_review`) |
| Fertilizer calculator (Maharashtra MPKV/PDKV RDF) | Working with local/reference data | Shows honest unavailable state for unsourced crops/regions |
| Crop calendar & offline dated tasks | Working | Saves directly to IndexedDB |
| Expense & income ledger (voice parser + CSV export) | Working | Parses English & Devanagari digits; requires user confirmation |
| Baburao AI companion (RAG cited fallback) | Working with local/reference data | Returns cited reference notes when no LLM key is present |
| Baburao live LLM responses (Gemini server-side) | Needs credentials | Requires **new rotated** `GEMINI_API_KEY` (never in client bundle) |
| Voice input / playback (Web Speech API) | Working | Vendor privacy note shown; graceful fallback if language voice missing |
| Bhashini speech recognition / TTS | Needs credentials | Requires `BHASHINI_USER_ID` + `BHASHINI_API_KEY` |
| Pest & disease 3-photo capture, checklist & KVK export | Working | Safe CIB&RC reminders; zero fake detections |
| Pest image ML inference | Needs credentials | Requires `PEST_INFERENCE_URL` + `PEST_INFERENCE_API_KEY` |
| Official MSP reference table (PIB) | Working with local/reference data | Verified Kharif/Rabi PIB releases in `reference-data/msp.json` |
| Live Mandi prices (Agmarknet) | Needs credentials | Requires `DATA_GOV_API_KEY` |
| Government scheme finder (PM-KISAN, PMFBY, SHC) | Working with local/reference data | Official `.gov.in` links & verification dates |
| Postgres cloud sync | Needs credentials | Schema blueprint in `apps/api/src/db/schema.ts` + `docker-compose.yml` |
| WhatsApp Business / IVR channel | Not started | Interface stub (`ChannelAdapter`) + design in `docs/channels.md` |
| Community pest signals | Not started | Privacy design note only in `docs/community-signals.md` |

## Quick Start

```bash
npm install
cp .env.example .env
# Optional: run backend API (port 4000) in one terminal
npm run dev:api
# Run web PWA (port 5173) in another terminal
npm run dev
```

## Verification Commands

```bash
npm run secret-scan
npm run lint
npm run typecheck
npm test
npm run eval:baburao
npm run build
npm run preview
npm run audit:prod
```

## Security Alert (Inherited Repo)

The original zip audit flagged a hardcoded Gemini API key inside `1.html`. That file is **not present** in this repository and secret scans pass (`0` findings). The owner **must still revoke and rotate that key** in Google AI Studio / Cloud Console immediately.

## Live Demo
- **Public Production PWA (Vercel):** https://mitti-mitra-gamma.vercel.app

## Documentation

- [docs/FULL_DOCUMENTATION.md](docs/FULL_DOCUMENTATION.md) *(complete master handbook)*
- [docs/SRS.md](docs/SRS.md) *(IEEE 830 / ISO 29148 Software Requirements Specification)*
- [docs/UML_DIAGRAMS.md](docs/UML_DIAGRAMS.md) *(Component, Class, ER, Sequence, State, and Flow diagrams)*
- [SECURITY.md](SECURITY.md)
- [docs/audit.md](docs/audit.md)
- [docs/architecture.md](docs/architecture.md)
- [docs/api.md](docs/api.md)
- [docs/database.md](docs/database.md)
- [docs/data-sources.md](docs/data-sources.md)
- [docs/ml-limitations.md](docs/ml-limitations.md)
- [docs/security.md](docs/security.md)
- [docs/privacy.md](docs/privacy.md)
- [docs/runbook.md](docs/runbook.md)
- [docs/channels.md](docs/channels.md)
- [docs/community-signals.md](docs/community-signals.md)
- [docs/open-questions.md](docs/open-questions.md)
- [TRANSLATION_REVIEW.md](TRANSLATION_REVIEW.md)
- [docs/PROGRESS.md](docs/PROGRESS.md)

---

*Part of Harsh Khamkar's **Web Apps & Products** track — browse [more projects in this topic](https://github.com/harshkhamkar26?tab=repositories&q=topic%3Aweb-app) or return to the [GitHub Profile](https://github.com/harshkhamkar26).*
