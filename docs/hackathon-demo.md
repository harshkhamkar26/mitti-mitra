# Mitti Mitra v3 — Hackathon Demonstration Guide

**Tagline:** *Your Farm. Your Data. Your Decisions.*  
**Live PWA:** https://mitti-mitra-gamma.vercel.app

## 3-Minute Pitch
Smallholder farmers in India do not trust opaque AI predictions that invent soil numbers, crop prices, or pesticide doses. **Mitti Mitra v3** is an offline-first agricultural operating system built around **six interconnected intelligence systems** — Farm, Environmental, Agronomic, Financial, AI, and Community — where deterministic science produces every number, every recommendation shows its evidence and limitations, and unavailable data abstains honestly.

## 5-Minute Live Demo Flow (2-Plot Maharashtra Farm)
1. Open **https://mitti-mitra-gamma.vercel.app** → Pick Marathi/Hindi/English → Continue without account → Consent → Farm setup.
2. Open **Digital Twin (`/digital-twin`)** → Tap **"Load 2-Plot Demo"** (visibly badged `DEMO DATA`, isolated from real records). Tap North Plot & South Plot on the offline GeoJSON SVG boundary map.
3. Open **Action Planner (`/planner`)** → Inspect separated *Recommendation / Alert / Reminder / My Task* items, expand **Why? Evidence & Limits**, and point out the **Abstentions** box refusing to guess satellite imagery without Sentinel-2 credentials.
4. Open **Weather (`/weather`)** and **Climate Risk (`/risk`)** → Show live Open-Meteo data, consecutive dry days, sowing/harvest windows, and origin badges (`forecast` vs `observed`).
5. Open **Baburao (`/baburao`)** → Tap the Marathi quick prompt: `"आज मी दोन गुंठे शेतामध्ये खत टाकलं आणि त्यासाठी ८५० रुपये खर्च झाले."` → Show extracted **2 guntha**, **fertilizer**, **₹850**, mandatory confirmation card → Confirm & Save to Ledger.
6. Open **Mandi & Offers (`/market`)** → Compare the demo buyer offer net realization (after transport & handling) against official PIB MSP.
7. Open **Finance (`/finance`)** → Show actual vs estimated revenue separation, cost/qtl, RoRE, and SVG category breakdown.
8. Open **Traceability (`/traceability`)** → Click **Open Public View** (`/lot/...`) showing zero farmer PII, exact GPS, or financials leaked.
9. Turn on **airplane mode** and refresh → App shell, Digital Twin, soil report, cached weather, tasks, and ledger remain fully usable.

## 10-Minute Technical Deep Dive
- Walk through `packages/agri-core` deterministic engines (`actionPlanner.ts`, `climateRisk.ts`, `voiceParser.ts`, `finance.ts`, `traceability.ts`, `sync.ts`).
- Walk through `apps/api/src/db/schema-v3.sql` (PostgreSQL + PostGIS) and `/api/v3/*` routes.
- Show CI pipeline (`.github/workflows/ci.yml`): secret scan + Gitleaks + lint + typecheck + 35 tests + 30/30 Baburao eval + **200 KB gzip bundle-budget gate** + `npm audit --omit=dev` (0 vulnerabilities).
