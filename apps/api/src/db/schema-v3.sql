-- Mitti Mitra v3 — Production PostgreSQL + PostGIS Schema Blueprint
-- Enables spatial plot boundaries, strict ownership/tenant isolation, audit trails,
-- explicit agricultural units, and idempotent offline synchronization.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_hash TEXT UNIQUE NOT NULL,
  preferred_language TEXT NOT NULL DEFAULT 'mr',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS farmer_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  village TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL,
  consent_version TEXT NOT NULL,
  granted BOOLEAN NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fpo_organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fpo_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES fpo_organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('member', 'admin')),
  share_crop_aggregates_consent BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, user_id)
);

CREATE TABLE IF NOT EXISTS farms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  village TEXT,
  operational_status TEXT DEFAULT 'owner_operated',
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS plots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  area_value NUMERIC NOT NULL CHECK (area_value > 0),
  area_unit TEXT NOT NULL CHECK (area_unit IN ('acre', 'guntha', 'hectare', 'bigha')),
  area_acres NUMERIC NOT NULL CHECK (area_acres > 0),
  soil_type TEXT,
  irrigation_source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS plot_boundaries (
  plot_id UUID PRIMARY KEY REFERENCES plots(id) ON DELETE CASCADE,
  geom geometry(Polygon, 4326) NOT NULL,
  geojson JSONB NOT NULL,
  source TEXT NOT NULL DEFAULT 'user_entered',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_plot_boundaries_geom ON plot_boundaries USING GIST (geom);

CREATE TABLE IF NOT EXISTS crop_cycles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plot_id UUID NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  crop_id TEXT NOT NULL,
  variety TEXT,
  sowing_date DATE,
  expected_harvest_date DATE,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS soil_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plot_id UUID NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  source_kind TEXT NOT NULL CHECK (source_kind IN ('manual', 'upload_confirmed', 'estimate')),
  document_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS soil_parameters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  soil_report_id UUID NOT NULL REFERENCES soil_reports(id) ON DELETE CASCADE,
  parameter_key TEXT NOT NULL,
  value NUMERIC,
  unit TEXT NOT NULL,
  provenance TEXT NOT NULL CHECK (provenance IN ('measured', 'extracted_unverified', 'estimated', 'not_available'))
);

CREATE TABLE IF NOT EXISTS weather_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  station_ref TEXT NOT NULL,
  observed_at TIMESTAMPTZ NOT NULL,
  source TEXT NOT NULL,
  payload_json JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS weather_forecasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lat_round NUMERIC NOT NULL,
  lon_round NUMERIC NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL,
  source TEXT NOT NULL,
  payload_json JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS satellite_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plot_id UUID NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  acquired_at DATE NOT NULL,
  source TEXT NOT NULL,
  resolution_m NUMERIC,
  cloud_cover_pct NUMERIC,
  ndvi_mean NUMERIC,
  ndwi_mean NUMERIC,
  quality_meta JSONB,
  processing_version TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS satellite_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  observation_id UUID NOT NULL REFERENCES satellite_observations(id) ON DELETE CASCADE,
  asset_kind TEXT NOT NULL,
  storage_key TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS farm_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plot_id UUID NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  occurred_on DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS irrigation_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plot_id UUID NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  applied_on DATE NOT NULL,
  depth_mm NUMERIC,
  method TEXT
);

CREATE TABLE IF NOT EXISTS fertilizer_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plot_id UUID NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  applied_on DATE NOT NULL,
  product_name TEXT NOT NULL,
  quantity_kg NUMERIC NOT NULL,
  source_ref TEXT
);

CREATE TABLE IF NOT EXISTS crop_health_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plot_id UUID NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  symptoms_json JSONB NOT NULL,
  model_status TEXT NOT NULL,
  candidates_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS farm_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  plot_id UUID REFERENCES plots(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  due_date DATE,
  kind TEXT NOT NULL DEFAULT 'user_task',
  done BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  plot_id UUID REFERENCES plots(id) ON DELETE SET NULL,
  kind TEXT NOT NULL,
  rule_version TEXT NOT NULL,
  lifecycle_stage TEXT NOT NULL,
  payload_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recommendation_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recommendation_id UUID NOT NULL REFERENCES recommendations(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  evidence_text TEXT NOT NULL,
  retrieved_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS ledger_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_id UUID REFERENCES farms(id) ON DELETE SET NULL,
  plot_id UUID REFERENCES plots(id) ON DELETE SET NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('expense', 'income')),
  category TEXT NOT NULL,
  amount_inr NUMERIC NOT NULL CHECK (amount_inr >= 0),
  is_estimated BOOLEAN NOT NULL DEFAULT FALSE,
  payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'pending')),
  note TEXT,
  occurred_on DATE NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS harvest_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plot_id UUID NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  crop_id TEXT NOT NULL,
  harvest_date DATE NOT NULL,
  quantity_qtl NUMERIC NOT NULL CHECK (quantity_qtl >= 0)
);

CREATE TABLE IF NOT EXISTS sales_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  harvest_id UUID REFERENCES harvest_records(id) ON DELETE SET NULL,
  quantity_qtl NUMERIC NOT NULL,
  price_per_qtl_inr NUMERIC NOT NULL,
  sold_on DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS buyer_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  commodity TEXT NOT NULL,
  buyer_label TEXT NOT NULL,
  offered_price_per_qtl_inr NUMERIC NOT NULL,
  transport_cost_inr NUMERIC NOT NULL DEFAULT 0,
  handling_cost_inr NUMERIC NOT NULL DEFAULT 0,
  offered_on DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS mandi_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market TEXT NOT NULL,
  state TEXT NOT NULL,
  commodity TEXT NOT NULL,
  variety TEXT,
  modal_price_inr NUMERIC NOT NULL,
  arrival_date DATE NOT NULL,
  source TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS scheme_records (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  official_url TEXT NOT NULL,
  last_verified_date DATE NOT NULL,
  payload_json JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS scheme_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scheme_id TEXT NOT NULL REFERENCES scheme_records(id),
  status TEXT NOT NULL,
  missing_docs_json JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_id UUID REFERENCES farms(id) ON DELETE SET NULL,
  doc_type TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS produce_lots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lot_code TEXT UNIQUE NOT NULL,
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  plot_id UUID REFERENCES plots(id) ON DELETE SET NULL,
  region_label TEXT NOT NULL,
  crop_name TEXT NOT NULL,
  variety TEXT,
  sowing_date DATE,
  harvest_date DATE,
  quantity_qtl NUMERIC NOT NULL,
  public_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS traceability_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lot_id UUID NOT NULL REFERENCES produce_lots(id) ON DELETE CASCADE,
  event_date DATE NOT NULL,
  stage TEXT NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  channel TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS synchronization_events (
  event_id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  client_updated_at TIMESTAMPTZ NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL
);
