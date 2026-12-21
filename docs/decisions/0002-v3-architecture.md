# ADR 0002: v3 Full-Stack Deployment, QR Generation, and Sync Decisions

Date: 2026-12-21

## Decisions
1. **Unified Vercel Full-Stack Deployment:** Add root `api/index.ts` bridging our existing Fastify 5 application (`apps/api/dist/app.js`) into a Vercel Serverless Function alongside the static PWA (`apps/web/dist`), plus `apps/api/Dockerfile` and `render.yaml` for dedicated container + PostgreSQL/PostGIS hosting.
2. **Offline GeoJSON Mapping:** Implement pure SVG polygon projection (`GeoPolygonSvg.tsx`) instead of heavyweight map tile SDKs so plot boundaries render 100% offline with zero external CDN requests and keep initial JS under the 200 KB gzip budget.
3. **`qrcode` Dependency:** Justified for generating genuine, scannable QR code data URLs inside the lazy-loaded `/traceability` and `/lot/:lotCode` routes (0 KB impact on initial JS, 0 vulnerabilities in `npm audit --omit=dev`).
