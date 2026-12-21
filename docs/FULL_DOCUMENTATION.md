# Mitti Mitra v2 — Complete Master Project Documentation

> **Tagline:** Soil Friend — *Farmer-first, offline-capable, honest agricultural intelligence for India.*  
> **Live Public URL:** https://mitti-mitra-gamma.vercel.app  
> **Core Rule:** *Never show a number, diagnosis, price, weather reading, or recommendation that was not actually computed or fetched.*

---

## Table of Contents
1. [Executive Overview & Persona](#1-executive-overview--persona)
2. [Audit & Evolution (Legacy → v2)](#2-audit--evolution-legacy--v2)
3. [Architecture & Monorepo Structure](#3-architecture--monorepo-structure)
4. [Brand Identity & Design System](#4-brand-identity--design-system)
5. [Agronomy Engine & Exact Formulas (`packages/agri-core`)](#5-agronomy-engine--exact-formulas)
6. [Backend API & Provider Adapters (`apps/api`)](#6-backend-api--provider-adapters)
7. [Frontend PWA Modules (`apps/web`)](#7-frontend-pwa-modules)
8. [Data Sources & Reference Data](#8-data-sources--reference-data)
9. [Security, Privacy & Compliance Posture](#9-security-privacy--compliance-posture)
10. [Testing, Evaluation & Quality Gates](#10-testing-evaluation--quality-gates)
11. [Deployment, Operations & Credentials](#11-deployment-operations--credentials)
12. [Documentation Index & UML / SRS Links](#12-documentation-index)
13. [Known Limitations, Expert Reviews & Roadmap](#13-known-limitations-expert-reviews--roadmap)

---

## 1. Executive Overview & Persona

Mitti Mitra is built around **Ramesh**, a 45-year-old Marathi-first smallholder farmer (2 acres in Maharashtra) using a budget Android phone over intermittent 3G:
- **Voice-first** with large mic buttons and speaker playback on every answer.
- **Language-first** onboarding with native Indic scripts (`मराठी`, `हिंदी`, `English` active; 6 more scaffolded).
- **Offline-first** via Workbox service worker + Dexie IndexedDB so saved farms, soil reports, weather, tasks, ledger entries, and chat history work in airplane mode.
- **Transparent honesty**: Every recommendation displays its inputs, cited source, confidence/limits, and a toll-free escalation path (**Kisan Call Centre: `1800-180-1551`** / local KVK).

---

## 2. Audit & Evolution (Legacy → v2)

The inherited `project/` folder was preserved verbatim as root git commit `a13193e`. Key defects resolved in v2:
- **Leaked Gemini key notice (`1.html`):** Not present in extracted workspace; secret scans pass (`0` findings); rotation reminder retained in `README.md`, `SECURITY.md`, and `docs/audit.md`.
- **Broken production build:** Legacy `<script src="script.js">` failed to bundle. Replaced by a single React 18 + Vite 5 + TypeScript PWA (`npm run build` + Workbox SW verified).
- **XSS (`innerHTML`):** Eliminated — React renders all user and assistant content as plain text nodes.
- **Fabricated intelligence:** Removed hardcoded soil deficiencies, fake upload timers, fake SMS claims, June 2025 dummy chats, and fake password login.
- **External CDN fragility:** Removed Unsplash hotlinks, Font Awesome CDN, and Google Fonts CDN.
- **Asset cleanup:** Flood-filled baked checkerboard pixels from Baburao (`205 KB` PNG → `30.3 KB` transparent WebP) and white background from logo (`14.9 KB` WebP), plus SVG favicon & PWA icons.

---

## 3. Architecture & Monorepo Structure

```text
mitti-mitra/
├─ apps/
│  ├─ web/                React 18 + Vite 5 + Tailwind 3 + Router v7 + i18next 27 + Dexie + Workbox PWA
│  └─ api/                Fastify 5 + Zod 4 + cookie/cors/multipart + 7 honest provider adapters
├─ packages/
│  └─ agri-core/          Pure deterministic TS agronomy engine (zero network, zero LLM)
├─ reference-data/        8 versioned JSON datasets with source URLs, dates & reviewStatus
├─ scripts/secret-scan.mjs Local secret scanner
├─ .githooks/pre-commit   Pre-commit secret scan hook
├─ .github/workflows/ci.yml GitHub Actions CI (Gitleaks, lint, typecheck, test, build, audit)
├─ docker-compose.yml     Local PostgreSQL 16 service
└─ docs/                  SRS, UML diagrams, architecture, API, DB, security, privacy, eval, runbook
```

See full UML diagrams in [UML_DIAGRAMS.md](UML_DIAGRAMS.md) and formal requirements in [SRS.md](SRS.md).

---

## 4. Brand Identity & Design System

Exact colors sampled directly from the supplied logo and Baburao illustration:
| Token | Hex | Usage |
|---|---|---|
| Primary Forest Green (`mm-primary`) | `#1F5127` | Headers, primary CTAs, active navigation |
| Leaf Green (`mm-leaf`) | `#79AD44` | Accents, healthy indicators |
| Turban / Sun Saffron (`mm-saffron` / `dark`) | `#F4942B` / `#B85A08` | Voice mic CTA, Baburao highlights |
| Marigold (`mm-marigold`) | `#FAB93E` | Warm secondary highlights |
| Water Blue (`mm-water` / `dark`) | `#51B0D0` / `#1A6A85` | Weather & irrigation |
| Soil Brown (`mm-soil`) | `#6D4934` | Secondary headings, borders, earthy grounding |
| High-Contrast Ink (`mm-ink`) | `#261C15` | Primary body copy (sunlight legible) |
| Warm Off-White (`mm-bg`) | `#FAF7F0` | Page canvas |

Typography: `18px` base size, generous line height (`1.65`), system + Noto Sans Devanagari fallback stack (zero CDN runtime fetch), minimum `48×48px` touch targets, accessible SVG nutrient bars differing by **color + icon + text label**.

---

## 5. Agronomy Engine & Exact Formulas

Located in `packages/agri-core/src/`:
- **Land Unit Conversion (`units.ts`):** `1 acre = 40 guntha = 0.4046856 ha = 4046.86 m²`. Bigha **always requires state selection** (UP Pucca `0.625`, Rajasthan Pucca `0.625` / Kachcha `0.40`, Bihar `0.625`, Gujarat `0.40`, Punjab/Haryana `0.2083`, West Bengal `0.3306`); Maharashtra explicitly rejects Bigha (uses Guntha/Acre on 7/12 extracts).
- **Soil Health Card Rating (`soil.ts`):** 12 ICAR-IISS / SHC parameters (`pH`, `EC`, `OC`, `N`, `P`, `K`, `S`, `Zn`, `Fe`, `Cu`, `Mn`, `B`). Visual no-test path returns coarse soil texture guidance labelled `"Estimate, not a measurement"` with zero invented numeric values.
- **Crop Suitability (`crops.ts`):** Weighted deterministic score across Season (25), Soil Type (20), Soil pH (20), Temperature (15), Water Availability (20). Missing factors lower confidence (`high` ≥80 max pts, `medium` ≥45, `low` <45).
- **FAO-56 Water Balance (`irrigation.ts`):**
  - Crop evapotranspiration: $ET_c = ET_0 \times K_c(\text{stage})$
  - Total Available Water: $TAW = 1000 \times (\theta_{FC} - \theta_{WP}) \times Z_r$
  - Readily Available Water: $RAW = p \times TAW$
  - Effective rain heuristic: 80% of daily rain ≥2 mm; skips irrigation when rain probability ≥60% and 48h rain ≥5 mm.
  - IMD alert thresholds: heavy rain ≥64.5 mm/24h, very heavy ≥115.6 mm, heat wave plains ≥40°C (severe ≥45°C), frost ≤4°C, wind spray cutoff ≥15 km/h.
- **Fertilizer Calculator (`fertilizer.ts`):** Maharashtra MPKV/PDKV RDF converted from kg/ha to kg/acre (× `0.4047`), adjusted by SHC bands (`+25%` Low, `100%` Medium, `-25%` High), converted to Urea (`46% N`), SSP (`16% P₂O₅`), MOP (`60% K₂O`), paired with organic options (FYM, compost, Rhizobium, PSB). Refuses to invent doses when crop/region has no sourced rule.
- **Crop Calendar (`calendar.ts`) & Voice Ledger (`ledger.ts`):** Generates sowing-to-harvest milestones; parses English and Devanagari digits (`०-९`) into confirmation-required expense/income drafts.

---

## 6. Backend API & Provider Adapters

Full endpoint reference in [api.md](api.md). Highlights:
- `GET /api/health` & `GET /api/status` (live transparent status of all 7 providers)
- `POST /api/auth/otp/request` & `/verify` (HMAC-SHA256, 5-min TTL, single-use, rate-limited, httpOnly refresh cookie)
- `GET /api/weather` (live Open-Meteo with TTL cache + FAO-56 + IMD alerts)
- `POST /api/soil/upload` (magic-byte allowlist JPEG/PNG/PDF, size cap, random storage filename outside web root)
- `POST /api/crops/recommend`, `POST /api/fertilizer/plan`
- `GET /api/mandi`, `GET /api/schemes`
- `POST /api/baburao/chat` (RAG retrieval + server-side Gemini adapter + daily token cap + `<UNTRUSTED_DOCUMENT>` prompt-injection guard)
- `POST /api/pest/analyze`, `POST /api/speech/transcribe`
- Hard guard: `MOCK_PROVIDERS=true` throws a fatal startup error when `NODE_ENV=production`.

---

## 7. Frontend PWA Modules

| Route | Component | Purpose |
|---|---|---|
| `/` | `DashboardPage` | Greeting + audio, weather, soil summary, today's tasks, MSP snapshot, quick actions |
| `/soil` | `SoilPage` | "No soil test" guide FIRST, manual 12-param SHC, upload + confirm, SVG traffic-light bars, PDF print, history |
| `/weather` | `WeatherPage` | Live Open-Meteo forecast, relative age timestamp, IMD alerts, FAO-56 irrigation advisor |
| `/baburao` | `BaburaoPage` | Voice + text companion, transparent Baburao avatar states, citations, offline sync queue |
| `/crops` | `CropsPage` | Weighted crop suitability with factor breakdown & confidence |
| `/fertilizer` | `FertilizerPage` | RDF calculator, organic options, crop calendar → offline dated Tasks |
| `/ledger` | `LedgerPage` | Voice/text expense & income tracker with confirmation & CSV export |
| `/pest` | `PestTriagePage` | 3-photo capture, honest unavailable state, symptom checklist, CIB&RC safety, KVK notes export |
| `/market` | `MarketSchemesPage` | Agmarknet live status, PIB MSP table, PM-KISAN / PMFBY / SHC portals |
| `/more` | `MorePage` | Navigation hub |
| `/settings` | `SettingsPage` | Language picker, provider status panel, JSON export, permanent data erase |

---

## 8. Data Sources & Reference Data

All 8 JSON files reside in `reference-data/` and are documented in [data-sources.md](data-sources.md): `land-units.json`, `soil-bands.json`, `soil-water-fao56.json`, `crops.json`, `fertilizer-rules.json`, `msp.json`, `schemes.json`, `rag-corpus.json`. Every agronomic file carries `reviewStatus: "needs_agronomist_review"`.

---

## 9. Security, Privacy & Compliance Posture

- **Runtime Dependency Security:** Upgraded `zod` to `4.x`, `i18next` to `27.x`, and `react-router-dom` to `7.x` — **`npm audit --omit=dev` reports `0 vulnerabilities`**.
- **Headers & CSP:** `apps/web/vercel.json` sets `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
- **Secret Scanning:** `npm run secret-scan` + `.githooks/pre-commit` + GitHub Actions Gitleaks (`.gitleaks.toml`).
- **Privacy (DPDP Act 2023 aligned, pending legal review):** Device-first guest mode, minimal data, opt-in GPS, explicit consent timestamp, JSON export, permanent erasure, zero personal content in LLM logs.

---

## 10. Testing, Evaluation & Quality Gates

- **Unit & API tests (`npm test`):** Vitest suite covering every deterministic formula in `agri-core` (18 tests) plus API security/honesty/rate-limit/magic-byte tests (6 tests).
- **Baburao retrieval eval (`npm run eval:baburao`):** 30-question multi-language eval (`docs/eval/baburao-questions.jsonl`, `reviewStatus: "unreviewed"`), scoring **30/30**.
- **Static checks:** `npm run secret-scan`, `npm run lint`, `npm run typecheck`, `npm run build`, `npm run audit:prod`.
- **Performance budget:** Initial JS **~125 KB gzip** (under 200 KB budget), route-level lazy chunks (2.5–5 KB gzip), all image assets ≤36 KB.

---

## 11. Deployment, Operations & Credentials

- **Live Web PWA:** https://mitti-mitra-gamma.vercel.app (Vercel project `sports8/mitti-mitra`, SSO/password protection disabled).
- **Local Development:**
  ```bash
  npm install
  cp .env.example .env
  npm run dev:api   # http://127.0.0.1:4000
  npm run dev       # http://localhost:5173
  ```
- **Optional Credentials (server-side only):** Rotated `GEMINI_API_KEY`, `DATA_GOV_API_KEY`, `BHASHINI_USER_ID`, `BHASHINI_API_KEY`, `SMS_PROVIDER` + `SMS_API_KEY`, `OCR_PROVIDER` + `OCR_API_KEY`, `PEST_INFERENCE_URL` + `PEST_INFERENCE_API_KEY`, `DATABASE_URL`.

---

## 12. Documentation Index

- [README.md](../README.md) · [SECURITY.md](../SECURITY.md) · [TRANSLATION_REVIEW.md](../TRANSLATION_REVIEW.md)
- [docs/SRS.md](SRS.md) · [docs/UML_DIAGRAMS.md](UML_DIAGRAMS.md) · [docs/PROGRESS.md](PROGRESS.md)
- [docs/audit.md](audit.md) · [docs/architecture.md](architecture.md) · [docs/api.md](api.md) · [docs/database.md](database.md)
- [docs/data-sources.md](data-sources.md) · [docs/ml-limitations.md](ml-limitations.md) · [docs/security.md](security.md) · [docs/privacy.md](privacy.md)
- [docs/runbook.md](runbook.md) · [docs/channels.md](channels.md) · [docs/community-signals.md](community-signals.md) · [docs/open-questions.md](open-questions.md)
- [docs/decisions/0001-monorepo-and-dependencies.md](decisions/0001-monorepo-and-dependencies.md)

---

## 13. Known Limitations, Expert Reviews & Roadmap

1. **Agronomist Sign-Off:** Verify SHC thresholds, crop requirements, MPKV/PDKV rules, Kharif 2026-27 Cotton MSP final rupee value, and `baburao-questions.jsonl`.
2. **Translations:** Native review for Marathi/Hindi; complete the 6 scaffolded Indic scripts.
3. **Legal & Field Testing:** DPDP counsel review, Playwright E2E + mobile Lighthouse CI, ClamAV/EXIF-stripping integration for uploads, and observed field sessions with 5–10 farmers over 3G/offline.
4. **Backend Hosting:** Deploy `apps/api` separately (e.g., Render/Fly/Railway/Vercel Functions) with rotated secrets and Postgres 16 to enable live LLM, Agmarknet, SMS OTP, and cloud sync.
