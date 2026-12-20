# Phase 0 Audit — Mitti Mitra

Date: 2026-12-20

## Verified findings on inherited workspace (`project/`)

1. **No git history:** The workspace contained no `.git` directory. Initialized `git init -b main` and committed the verbatim inherited `project/` directory as root commit `a13193e`.
2. **Leaked API key check (`1.html`):**
   - `1.html` was **not present** in the extracted workspace directory.
   - Regex secret scan across all inherited text files (`AIza...`, `GEMINI`, `api_key`, `secret`) returned **0 matches**.
   - **Action still required by owner:** Because the original `mitti_mitra_vini.zip` audit reported a hardcoded Google Gemini key in `1.html`, treat that key as compromised and **revoke/rotate it immediately in Google AI Studio / Cloud Console**.
3. **Broken production build:** Inherited `project/index.html` loaded legacy `<script src="script.js">` without `type="module"`, so Vite warned and emitted `dist/` without `script.js`. React `src/App.tsx` was an unused Bolt.new starter placeholder.
4. **Two conflicting architectures:** Legacy vanilla HTML/CSS/JS vs unused React+TS starter. Decision: single React 18 + TypeScript PWA (`apps/web`), Fastify API (`apps/api`), pure deterministic `packages/agri-core`.
5. **XSS vulnerability:** Legacy `script.js` inserted untrusted user strings via `innerHTML` in `addMessage`. Eliminated in React port (text nodes only).
6. **Fabricated intelligence removed:** Keyword `if/else` soil/crop/fertilizer claims, fake file-analysis timers, fake SMS promises, hardcoded June 2025 saved chats, and fake login form are **not ported**.
7. **External network fragility:** Removed Unsplash hotlink, `.bolt/prompt` hotlink rule, Font Awesome CDN, and Google Fonts CDN.
8. **Brand assets cleaned & sampled:**
   - Removed baked checkerboard background from Baburao PNG via edge + pocket flood-fill → `apps/web/public/assets/baburao.webp` (30.3 KB).
   - Removed white box from logo JPG → `apps/web/public/assets/mitti-mitra-logo.webp` (14.9 KB).
   - Generated clean SVG favicon and PWA icons (`pwa-192.png`, `pwa-512.png`, `apple-touch-icon.png`).
   - Sampled exact brand colors: Soil brown `#6D4934`, Leaf green `#79AD44`, Sun/turban saffron `#F4942B` / `#F59328`, Marigold yellow `#FAB93E`, Water blue `#51B0D0`, Kurta rust `#C66825`.
9. **Housekeeping:** Replaced placeholder package name with `mitti-mitra` workspace monorepo. Added `.env.example`, `.gitleaks.toml`, local `scripts/secret-scan.mjs`, GitHub Actions CI, and `docker-compose.yml`.
