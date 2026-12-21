# Software Requirements Specification (SRS) — Mitti Mitra v2

**Standard:** Structured following IEEE 830 / ISO/IEC/IEEE 29148 conventions.  
**Version:** 2.0.0  
**Date:** 2026-12-21  
**Status:** Active baseline — all agronomy tables carry `reviewStatus: "needs_agronomist_review"`.

---

## 1. Introduction

### 1.1 Purpose
This SRS specifies the functional, non-functional, interface, security, and honesty requirements for **Mitti Mitra ("Soil Friend") v2**, an offline-capable, voice-friendly Progressive Web App (PWA) for smallholder farmers in India.

### 1.2 Scope
Mitti Mitra replaces an inherited Bolt.new static prototype with a production-structured monorepo (`packages/agri-core`, `apps/web`, `apps/api`, `reference-data`). **Inviolable Core Rule:** *the system never displays a number, diagnosis, price, weather reading, or recommendation that it did not actually compute or fetch.*

### 1.3 Definitions & Acronyms
| Term | Definition |
|---|---|
| **SHC** | Soil Health Card scheme (Government of India / ICAR-IISS) |
| **FAO-56** | FAO Irrigation and Drainage Paper No. 56 (`ETc = ET0 × Kc`) |
| **TAW / RAW** | Total / Readily Available soil Water (mm) |
| **RDF** | Recommended Dose of Fertilizers (N:P2O5:K2O kg/ha) |
| **MSP** | Minimum Support Price announced by GoI via PIB |
| **KVK** | Krishi Vigyan Kendra (district agricultural extension center) |
| **KCC** | Kisan Call Centre (toll-free `1800-180-1551`) |
| **DPDP** | Digital Personal Data Protection Act, 2023 (India) |

### 1.4 Primary User Persona ("Ramesh")
45-year-old Marathi-first farmer, 2-acre farm in Maharashtra, reads Hindi, limited English, budget Android phone, intermittent 3G, never had a formal soil test, prefers short spoken guidance over paragraphs, distrusts ads and unverified numbers.

---

## 2. Overall Description

### 2.1 Product Perspective
Three-tier offline-first architecture:
1. **Frontend PWA (`apps/web`):** Deployed publicly on Vercel (`https://mitti-mitra-gamma.vercel.app`), persists user data locally via Dexie IndexedDB and Workbox precaching.
2. **Shared Agronomy Core (`packages/agri-core`):** Pure deterministic TypeScript calculations with zero network or LLM calls.
3. **Backend API (`apps/api`):** Fastify 5 server hosting external provider adapters, OTP auth, magic-byte upload validation, and server-side secret isolation.

### 2.2 Operating Environment
- Client: Budget Android Chrome / modern evergreen browsers, 360px+ viewport, intermittent 3G / airplane mode.
- Server: Node.js 22–24 LTS (ESM), optional PostgreSQL 16 (`docker-compose.yml`).

### 2.3 Constraints & Assumptions
- No third-party CDNs (Google Fonts, Font Awesome, Unsplash hotlinks) at runtime.
- API keys strictly server-side; browser never calls paid LLM/mandi/SMS endpoints directly.
- Agronomic thresholds, fertilizer doses, crop rules, and MSPs require ongoing source verification and human agronomist review.

---

## 3. Functional Requirements (Traceable to Implementation)

| ID | Requirement | Verification / Status |
|---|---|---|
| **FR-01** | **Language-first onboarding:** First screen displays language choices in native scripts (`मराठी`, `हिंदी`, `English` active; `ગુજરાતી`, `ਪੰਜਾਬੀ`, `தமிழ்`, `తెలుగు`, `ಕನ್ನಡ`, `বাংলা` scaffolded). | Implemented (`OnboardingPage.tsx`, `i18n.ts`) |
| **FR-02** | **Guest & OTP auth:** Support passwordless Phone+OTP (HMAC-hashed, single-use, 5-min TTL, rate-limited) and device-only Guest mode. | Guest working; OTP dev-console working; SMS needs credentials |
| **FR-03** | **Consent, Export & Erasure:** Plain-language consent step; one-tap JSON export and permanent local erasure in Settings. | Implemented (`SettingsPage.tsx`, `db.ts`) |
| **FR-04** | **Farm & Field Area Conversion:** Explicit conversion among acre, guntha (40 = 1 acre), hectare, and **state-specific bigha**; refuses blind bigha conversion without state and rejects Maharashtra bigha honestly. | Implemented & unit-tested (`units.ts`) |
| **FR-05** | **Soil Intelligence (4 Paths):** Put *"I don't have a soil test"* first with zig-zag sampling steps and visual estimate labelled **"Estimate, not a measurement"**; support 12-param SHC manual entry, upload with **mandatory side-by-side confirm screen**, provenance tags, accessible SVG traffic-light bars, printable PDF, and history. | Implemented & unit-tested (`soil.ts`, `SoilPage.tsx`) |
| **FR-06** | **Rule-Based Crop Recommendation:** Score crops deterministically across season, soil type, pH, temperature, and water availability; show Good/Caution/Risk/Missing breakdown and lower confidence when inputs are missing. | Implemented & unit-tested (`crops.ts`, `CropsPage.tsx`) |
| **FR-07** | **Live Weather & FAO-56 Irrigation:** Fetch Open-Meteo 7-day forecast + `et0_fao_evapotranspiration`; cache in IndexedDB with exact age timestamp; compute `ETc = ET0 × Kc`, TAW, RAW, irrigation advice, and IMD alerts. | Implemented & unit-tested (`irrigation.ts`, `WeatherPage.tsx`) |
| **FR-08** | **Fertilizer & Crop Calendar:** Compute soil-test-adjusted Maharashtra MPKV/PDKV RDF converted to Urea/SSP/MOP kg/acre with organic options; return `available: false` for unsourced crops/regions; generate dated offline tasks. | Implemented & unit-tested (`fertilizer.ts`, `calendar.ts`) |
| **FR-09** | **Voice Expense & Income Ledger:** Parse English and Devanagari numerals (`०-९`) deterministically; require user confirmation before saving; calculate expense/income/net; export CSV. | Implemented & unit-tested (`ledger.ts`, `LedgerPage.tsx`) |
| **FR-10** | **Baburao Companion (RAG + Voice):** Voice-first chat with transparent CSS-state avatar, XSS-safe rendering, RAG citations, `<UNTRUSTED_DOCUMENT>` prompt-injection delimiters, daily token cap, offline sync queue, and honest fallback when `GEMINI_API_KEY` is unset. | RAG fallback working; Gemini needs credentials |
| **FR-11** | **Pest & Disease Triage:** 3-photo capture (leaf, plant, field), honest unavailable state when ML inference is unset, symptom checklist, CIB&RC safety reminder, downloadable KVK escalation notes + `1800-180-1551` quick-dial. | Checklist/export working; ML needs credentials |
| **FR-12** | **Market Prices & Schemes:** Live Agmarknet adapter (honest `not_configured` when key missing), official PIB MSP table with release dates, PM-KISAN / PMFBY / SHC scheme finder with official `.gov.in` links. | PIB MSP & schemes working; Agmarknet needs credentials |
| **FR-13** | **Provider Status Transparency:** `/api/status` and Settings display exact live/unconfigured state for all 7 provider adapters. | Implemented & API-tested |
| **FR-14** | **Future Outreach Channels (Stub):** Provide `ChannelAdapter` interface for WhatsApp Business and IVR without building them yet. | Interface & `docs/channels.md` |
| **FR-15** | **Community Pest Signals (Design):** Document privacy/k-anonymity design only; do not collect or expose individual locations. | `docs/community-signals.md` |

---

## 4. Non-Functional Requirements

| ID | Category | Requirement | Verified Result |
|---|---|---|---|
| **NFR-01** | Performance | Initial JS gzip bundle ≤ 200 KB; route-level code splitting; images ≤ 60 KB each. | **124.57 KB gzip** initial JS; `baburao.webp` 30.3 KB; `mitti-mitra-logo.webp` 14.9 KB |
| **NFR-02** | Offline Resilience | Previously loaded data readable with no signal; Workbox precache. | 40 precached assets (609.9 KiB); Dexie persistence |
| **NFR-03** | Accessibility | Base 18px type, ≥48px touch targets, color + icon + text nutrient bars, visible focus, `aria-live`, keyboard operable. | Implemented in Tailwind tokens & components (TalkBack field check pending) |
| **NFR-04** | Security | 0 secrets in git/client bundle, magic-byte upload checks, strict CSP/HSTS/CORS/security headers, 0 high/prod `npm audit` vulnerabilities, XSS-safe rendering, `MOCK_PROVIDERS` blocked in prod. | **0 prod vulns** (`npm audit --omit=dev`); **0 secrets**; unit/API tests green |
| **NFR-05** | Privacy | Minimal data, district-level default location, explicit consent, export & erase, no prompt PII logging. | Documented in `docs/privacy.md` (legal review pending) |
| **NFR-06** | Maintainability | TypeScript strict mode across all workspaces, ESLint clean, Vitest unit + API test suite, CI workflow. | `typecheck` pass, `lint` 0 errors, `24/24` tests pass |
| **NFR-07** | Reliability / Honesty | Zero fabricated numbers, dates, or diagnoses across every screen and API error path. | Enforced by unit/API tests and adapter contracts |

---

## 5. External Interface Requirements

- **User Interfaces:** Mobile-first responsive web PWA (360px–1600px), bottom navigation with Icon + Label.
- **Software Interfaces:** Open-Meteo REST API, Gemini REST API (server-side), data.gov.in Agmarknet API, Bhashini ULCA pipeline, SMS OTP gateway, Pest ML endpoint, optional Postgres 16.
- **Communications:** HTTPS enforced (HSTS on Vercel); httpOnly `SameSite=Lax` cookies for refresh tokens.

---

## 6. Pending Verification & Expert Sign-Off
1. Agronomist review of all `reference-data/*.json` files and `docs/eval/baburao-questions.jsonl`.
2. Native-speaker review of Marathi (`mr`) and Hindi (`hi`) strings, plus translation of 6 scaffolded Indic scripts.
3. Legal review of DPDP Act 2023 alignment prior to public launch.
4. Automated Playwright E2E, mobile Lighthouse CI, and observed field sessions with 5–10 farmers on budget Android devices.
