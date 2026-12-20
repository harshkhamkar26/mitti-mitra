/**
 * PostgreSQL schema blueprint (Drizzle-compatible SQL specification).
 * Used when DATABASE_URL is configured via docker-compose.yml / production Postgres.
 * No passwords are stored anywhere — auth is OTP-only.
 */
export const POSTGRES_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  phone_hash TEXT UNIQUE NOT NULL,
  preferred_language TEXT NOT NULL DEFAULT 'mr',
  consent_accepted_at TIMESTAMPTZ NOT NULL,
  consent_version TEXT NOT NULL DEFAULT '1.0',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS farms (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  village TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fields (
  id UUID PRIMARY KEY,
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  area_value NUMERIC NOT NULL,
  area_unit TEXT NOT NULL,
  area_acres NUMERIC NOT NULL,
  soil_type TEXT,
  irrigation_source TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS soil_reports (
  id UUID PRIMARY KEY,
  field_id UUID NOT NULL REFERENCES fields(id) ON DELETE CASCADE,
  source_kind TEXT NOT NULL, -- manual | upload_confirmed | estimate
  payload_json JSONB NOT NULL,
  storage_object_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id UUID PRIMARY KEY,
  field_id UUID NOT NULL REFERENCES fields(id) ON DELETE CASCADE,
  entry_type TEXT NOT NULL, -- expense | income
  category TEXT NOT NULL,
  amount_inr NUMERIC NOT NULL,
  note TEXT,
  occurred_on DATE NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;
