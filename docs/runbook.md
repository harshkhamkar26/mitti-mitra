# Operations Runbook

## Local Setup
1. `npm install`
2. Copy `.env.example` to `.env` (leave optional keys blank for honest `not_configured` mode).
3. Optional Postgres: `docker compose up -d`.
4. Start API: `npm run dev:api` (`http://127.0.0.1:4000`).
5. Start Web PWA: `npm run dev` (`http://localhost:5173`).

## Production Build Verification
```bash
npm run build
npm run preview   # Serves apps/web/dist on http://localhost:4173
```

## Credential Rotation
- **Gemini API Key:** Generate a new key in Google AI Studio, revoke the legacy key, set `GEMINI_API_KEY` on server only.
- **JWT / OTP Secrets:** Generate with `openssl rand -hex 32`.
- **Agmarknet Key:** Register at https://data.gov.in for `DATA_GOV_API_KEY`.
- **Bhashini:** Register at https://bhashini.gov.in/ulca for `BHASHINI_USER_ID` & `BHASHINI_API_KEY`.
