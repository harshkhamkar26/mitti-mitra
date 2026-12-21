# Mitti Mitra v2 — UML Diagrams

All diagrams below use supported Mermaid syntax and reflect the **verified implemented architecture** in this repository.

---

## 1. System Component / Deployment Diagram

```mermaid
flowchart LR
  Farmer["Farmer (Ramesh)\nBudget Android / 3G / Offline"]
  subgraph WebPWA["apps/web (Vercel Production PWA)"]
    UI["React 18 + Router v7 + i18next"]
    SW["Workbox Service Worker\n(40 precached assets)"]
    Dexie["IndexedDB (Dexie)\nmitti_mitra_v2"]
    CoreW["packages/agri-core\n(Pure Deterministic TS)"]
  end

  subgraph Backend["apps/api (Fastify 5 + Zod 4)"]
    Routes["REST API\n/api/auth, /weather, /soil,\n/crops, /fertilizer, /mandi,\n/baburao, /pest, /schemes"]
    Adapters["Provider Adapter Layer\n(Explicit not_configured states)"]
    CoreA["packages/agri-core"]
    RAG["RAG Retriever\n(rag-corpus.json)"]
    Store["Local Storage / Future S3\n(Magic-byte checked uploads)"]
  end

  subgraph External["External Services"]
    OpenMeteo["Open-Meteo API\n(No key required)"]
    Gemini["Gemini API\n(GEMINI_API_KEY)"]
    Agmarknet["data.gov.in Agmarknet\n(DATA_GOV_API_KEY)"]
    Bhashini["Bhashini ULCA\n(Speech ASR/TTS)"]
    SMS["SMS OTP Provider"]
    PestML["Pest Inference API"]
    PG["PostgreSQL 16\n(docker-compose / prod)"]
  end

  Farmer --> UI
  UI --> SW
  UI --> Dexie
  UI --> CoreW
  UI -. "Direct no-key fallback" .-> OpenMeteo
  UI --> Routes
  Routes --> CoreA
  Routes --> RAG
  Routes --> Adapters
  Routes --> Store
  Adapters --> OpenMeteo
  Adapters --> Gemini
  Adapters --> Agmarknet
  Adapters --> Bhashini
  Adapters --> SMS
  Adapters --> PestML
  Backend -. "Optional DATABASE_URL" .-> PG
```

---

## 2. Class Diagram — `packages/agri-core` & Provider Adapters

```mermaid
classDiagram
  class SoilRatingResult {
    +SoilRatingItem[] items
    +summaryCounts
    +boolean hasAnyMeasured
    +boolean hasAnyEstimated
    +string sourceName
    +string retrievedDate
    +ReviewStatus reviewStatus
  }

  class SoilRatingItem {
    +SoilParameterKey parameter
    +number value
    +ProvenanceTag provenance
    +BandStatus status
    +string bandLabel
    +string sourceUrl
  }

  class CropScoreResult {
    +CropDefinition crop
    +number score
    +number evaluatedMax
    +string confidence
    +CropFactorBreakdown[] factors
  }

  class IrrigationAdvice {
    +string action
    +number daysUntilIrrigation
    +number etcMmToday
    +number kc
    +string stage
    +number tawMm
    +number rawMm
  }

  class FertilizerPlanAvailable {
    +boolean available
    +perAcreKg
    +forFieldKg
    +FertilizerSplitTask[] schedule
    +string[] organicOptions
    +number costPerAcreInr
  }

  class WeatherProvider {
    <<interface>>
    +getForecast(lat, lon) WeatherResult
    +health() ProviderHealth
  }

  class LlmProvider {
    <<interface>>
    +chat(params) LlmReply
    +health() ProviderHealth
  }

  class MandiProvider {
    <<interface>>
    +getPrices(commodity, state) MandiResult
    +health() ProviderHealth
  }

  class OcrProvider {
    <<interface>>
    +extractSoilCard(buf, mime) OcrResult
    +health() ProviderHealth
  }

  class SpeechProvider {
    <<interface>>
    +transcribe(audioBase64, lang) SpeechResult
    +health() ProviderHealth
  }

  class PestInferenceProvider {
    <<interface>>
    +analyzeImages(count, notes) PestResult
    +health() ProviderHealth
  }

  class SmsProvider {
    <<interface>>
    +sendOtp(phone, code) SmsResult
    +health() ProviderHealth
  }

  class ChannelAdapter {
    <<interface>>
    +string channel
    +sendText(recipientId, text, lang) void
  }

  SoilRatingResult "1" *-- "12" SoilRatingItem
```

---

## 3. Entity-Relationship (ER) Diagram — Data Model

```mermaid
erDiagram
  USERS ||--o{ FARMS : owns
  FARMS ||--o{ FIELDS : contains
  FIELDS ||--o{ SOIL_REPORTS : records
  FIELDS ||--o{ LEDGER_ENTRIES : tracks
  FIELDS ||--o{ TASKS : schedules

  USERS {
    uuid id PK
    text phone_hash UK
    text preferred_language
    timestamptz consent_accepted_at
    text consent_version
  }

  FARMS {
    uuid id PK
    uuid user_id FK
    text name
    text state
    text district
    text village
    double latitude
    double longitude
  }

  FIELDS {
    uuid id PK
    uuid farm_id FK
    text name
    numeric area_value
    text area_unit
    numeric area_acres
    text soil_type
    text water_availability
  }

  SOIL_REPORTS {
    uuid id PK
    uuid field_id FK
    text source_kind
    jsonb payload_json
    text storage_object_key
    timestamptz created_at
  }

  LEDGER_ENTRIES {
    uuid id PK
    uuid field_id FK
    text entry_type
    text category
    numeric amount_inr
    numeric acres
    date occurred_on
  }

  TASKS {
    uuid id PK
    uuid field_id FK
    text title
    date due_date
    text category
    boolean done
  }
```

---

## 4. Sequence Diagram — Passwordless Phone + OTP Authentication

```mermaid
sequenceDiagram
  actor F as Farmer
  participant W as apps/web (OnboardingPage)
  participant A as apps/api (/api/auth/otp)
  participant S as SmsProvider

  F->>W: Enter 10-digit mobile number
  W->>A: POST /api/auth/otp/request
  A->>A: Zod validate + phone/IP rate limit
  A->>A: Generate 6-digit OTP + HMAC-SHA256 hash (5 min TTL)
  A->>S: sendOtp(phone, code)
  alt SMS configured
    S-->>A: sent
    A-->>W: 200 { status: "sent", devMode: false }
  else Dev mode (no SMS key)
    S-->>A: dev_console (logs OTP to server console)
    A-->>W: 200 { status: "sent", devMode: true }
  end
  F->>W: Enter 6-digit OTP
  W->>A: POST /api/auth/otp/verify
  A->>A: Check expiry, attempts <= 5, HMAC match
  A-->>W: 200 Set-Cookie mm_refresh (httpOnly) + accessToken
```

---

## 5. Sequence Diagram — Soil Health Card Upload & Mandatory Confirmation

```mermaid
sequenceDiagram
  actor F as Farmer
  participant W as SoilPage (apps/web)
  participant A as POST /api/soil/upload
  participant O as OcrProvider
  participant C as agri-core (rateSoilSample)
  participant DB as Dexie IndexedDB

  F->>W: Select JPEG / PNG / PDF report
  W->>W: Show local image preview immediately
  W->>A: Upload multipart file
  A->>A: Check size cap + magic bytes (JPEG/PNG/PDF)
  alt Invalid magic bytes
    A-->>W: 415 Unsupported Media Type
  else Valid file
    A->>A: Save with random hex name outside web root
    A->>O: extractSoilCard(buffer, mime)
    O-->>A: Extracted values OR not_configured notice
    A-->>W: Return OCR notice + confirmation required
  end
  F->>W: Review & edit values side-by-side (confirm step)
  F->>W: Tap "Confirm & Save Measured Values"
  W->>DB: Persist soilReport (provenance = measured)
  W->>C: rateSoilSample(sample)
  C-->>W: Traffic-light ratings + ICAR/SHC sources
```

---

## 6. Sequence Diagram — Baburao RAG Chat & Honesty Guard

```mermaid
sequenceDiagram
  actor F as Farmer
  participant W as BaburaoPage
  participant Q as Dexie syncQueue
  participant A as POST /api/baburao/chat
  participant R as RAG Retriever
  participant L as Gemini LlmProvider

  F->>W: Speak or type question
  alt Device is offline
    W->>Q: Queue message ("waiting_to_send")
    W-->>F: Show offline notice & saved queue state
  else Online
    W->>A: POST { message, language, contextSummary }
    A->>A: Rate limit + Zod validate
    A->>R: retrieveRelevantChunks(message)
    R-->>A: Cited official chunks (or empty)
    alt GEMINI_API_KEY configured
      A->>L: System prompt + <UNTRUSTED_DOCUMENT> + sources
      L-->>A: Reply grounded in sources (token count logged only)
    else Key not configured
      A-->>W: Cited RAG fallback OR honest unavailable message
    end
    W-->>F: Render text safely (no innerHTML) + Speaker button
  end
```

---

## 7. State Diagram — Baburao Avatar & Sync Queue

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Listening: Mic button pressed
  Listening --> Thinking: Transcript captured
  Thinking --> Speaking: User taps Listen (TTS)
  Thinking --> Idle: Reply displayed
  Speaking --> Idle: Playback ends / Stop pressed

  state "Offline Sync Queue Item" as Sync {
    [*] --> waiting_to_send
    waiting_to_send --> sent: Reconnected & API 200
    waiting_to_send --> failed: API error
  }
```

---

## 8. Farmer Core Flow (Use Case / Journey Flowchart)

```mermaid
flowchart TD
  Start["First Launch"] --> Lang["Pick Language (मराठी / हिंदी / English / 6 scaffolded)"]
  Lang --> Mode{"Account Choice"}
  Mode -->|"Guest (Device Only)"| Consent["Plain-language Consent"]
  Mode -->|"Phone + OTP"| Consent
  Consent --> Farm["Create Farm & Field\n(Acre / Guntha / Ha / State-specific Bigha)"]
  Farm --> Home["Dashboard (Weather, Tasks, Soil, MSP)"]
  Home --> Soil["Soil Screen\n('No soil test' first!)"]
  Home --> Weather["Weather & FAO-56 Irrigation"]
  Home --> Crops["Rule-Based Crop Recommendation"]
  Home --> Fert["Fertilizer, Calendar & Tasks"]
  Home --> Ledger["Voice Ledger (₹) + CSV"]
  Home --> Pest["3-Photo Pest Checklist & KVK Export"]
  Home --> Market["Agmarknet Status, PIB MSP & Schemes"]
  Home --> Baburao["Baburao Voice + Cited Chat"]
  Home --> Settings["Settings: Export JSON / Erase Data / Provider Status"]
```
