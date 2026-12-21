# Deployment Architecture — Mitti Mitra v3

- **Frontend PWA (`apps/web`):** Deployed publicly on Vercel at https://mitti-mitra-gamma.vercel.app (project `sports8/mitti-mitra`, SSO/password protection disabled, strict CSP + HSTS headers in `apps/web/vercel.json`, `/api/*` excluded from SPA rewrites).
- **Backend API (`apps/api`):** Ready for deployment to Render / Railway / Fly.io / AWS / GCP with Node.js 22–24 LTS and PostgreSQL 16 + PostGIS (`apps/api/src/db/schema-v3.sql`).
- **Required secrets (server-side only):** `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `OTP_PEPPER`, `DATABASE_URL`, rotated `GEMINI_API_KEY`, `DATA_GOV_API_KEY`, `BHASHINI_*`, `SMS_*`, `OCR_*`, `PEST_INFERENCE_*`, `SENTINEL_CLIENT_ID` / GEE credentials.
- **Production guard:** Never set `MOCK_PROVIDERS=true` in production (server refuses to start).
