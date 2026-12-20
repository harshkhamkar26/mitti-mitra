# API Reference (`apps/api`)

All requests validated with `zod`. Strict CORS allowlist and security headers enabled on all responses.

| Method & Path | Purpose | Unconfigured / Offline behavior |
|---|---|---|
| `GET /api/health` | Liveness + database mode + mock flag | Always returns JSON status |
| `GET /api/status` | Transparent status of all 7 provider adapters | Lists `configured`, `not_configured`, `dev_console`, or `demo_mock` |
| `POST /api/auth/otp/request` | Request 6-digit single-use OTP (rate limited) | Dev mode logs OTP to server console; prod returns 503 if SMS unset |
| `POST /api/auth/otp/verify` | Verify OTP; sets httpOnly refresh cookie + returns short-lived access JWT | 401 on wrong/expired OTP; 429 after 5 attempts |
| `GET /api/auth/session` | Check httpOnly refresh cookie session | `{ authenticated: false }` |
| `POST /api/auth/logout` | Clear refresh cookie | `{ ok: true }` |
| `GET /api/weather?lat&lon&cropId&soilType&dayAfterSowing` | Open-Meteo 7-day forecast (cached) + IMD alerts + FAO-56 advice | 502 with error if unreachable |
| `POST /api/soil/upload` | Validate uploaded report via magic bytes, save outside web root | 415 on invalid file header; OCR returns `not_configured` until set |
| `POST /api/crops/recommend` | Deterministic `agri-core` suitability ranking | Pure local computation |
| `POST /api/fertilizer/plan` | Deterministic MPKV/PDKV RDF calculation | `available: false` for unsourced crop/region |
| `GET /api/mandi?commodity&state` | Live Agmarknet prices + PIB MSP reference | `live.status: "not_configured"` when `DATA_GOV_API_KEY` missing |
| `GET /api/schemes` | Curated PM-KISAN, PMFBY, SHC metadata | Returns `reference-data/schemes.json` |
| `POST /api/baburao/chat` | RAG + server-side Gemini adapter + daily token cap | Returns cited RAG note with `status: "not_configured"` when key missing |
| `POST /api/pest/analyze` | External pest image inference adapter | `status: "not_configured"`, empty `candidates[]` |
| `POST /api/speech/transcribe` | Bhashini ULCA STT adapter | `status: "not_configured"` until credentials set |
