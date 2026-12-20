# ADR 0001: Monorepo Architecture and Dependencies

Date: 2026-12-20

## Decision
Use npm workspaces (`packages/agri-core`, `apps/web`, `apps/api`) with React 18 + Vite 5 + Tailwind 3 + Fastify 5.

## Dependency Justifications
- `zod`: Shared runtime validation for API payloads and config.
- `react-router-dom`: Route-level code splitting for mobile PWA navigation.
- `i18next` / `react-i18next`: Multi-script Indic i18n from first commit.
- `dexie`: Ergonomic IndexedDB wrapper for offline-first persistence and sync queue.
- `vite-plugin-pwa`: Workbox service worker & installable web app manifest.
- `lucide-react`: Crisp lightweight tree-shaken icons (replaces Font Awesome CDN).
- `fastify`, `@fastify/cors`, `@fastify/cookie`, `@fastify/multipart`: Fast typed HTTP API with cookie auth & upload handling.
- `vitest`: Fast TypeScript unit & API test runner.
- `tsx`: Local TypeScript dev server for `apps/api`.
- **Charts:** Zero chart library installed — accessible hand-built SVG traffic-light bars keep the bundle under the 200 KB gzip budget.
