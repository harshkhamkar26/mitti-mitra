# Database Blueprint

- **Client offline store:** Dexie IndexedDB (`mitti_mitra_v2`) in `apps/web/src/lib/db.ts` with tables: `profile`, `farms`, `fields`, `soilReports`, `weatherCache`, `tasks`, `ledger`, `chats`, `syncQueue`.
- **Server Postgres store:** Drizzle-compatible SQL DDL in `apps/api/src/db/schema.ts` and local container definition in `docker-compose.yml` (`postgres:16-alpine`).
- **No passwords stored:** `users` stores only `phone_hash` and DPDP consent metadata (`consent_accepted_at`, `consent_version`).
- **Conflict rule (future sync):** Last-write-wins per field timestamp (`updated_at`).
