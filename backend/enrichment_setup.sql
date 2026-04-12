-- RainTwin enrichment schema migration
-- Extends the platform around existing geospatial/base building tables.

BEGIN;

-- 1) city_financial_signals
CREATE TABLE IF NOT EXISTS city_financial_signals (
  id SERIAL PRIMARY KEY,
  city TEXT UNIQUE NOT NULL,
  water_rate_usd_per_kgal FLOAT,
  wastewater_rate_usd_per_kgal FLOAT,
  utility_cost_pressure_score FLOAT,
  source_url TEXT,
  effective_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE city_financial_signals
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS water_rate_usd_per_kgal FLOAT,
  ADD COLUMN IF NOT EXISTS wastewater_rate_usd_per_kgal FLOAT,
  ADD COLUMN IF NOT EXISTS utility_cost_pressure_score FLOAT,
  ADD COLUMN IF NOT EXISTS source_url TEXT,
  ADD COLUMN IF NOT EXISTS effective_date DATE,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'city_financial_signals_city_key'
      AND conrelid = 'city_financial_signals'::regclass
  ) THEN
    ALTER TABLE city_financial_signals
      ADD CONSTRAINT city_financial_signals_city_key UNIQUE (city);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_city_financial_signals_city ON city_financial_signals (city);
CREATE INDEX IF NOT EXISTS idx_city_financial_signals_effective_date ON city_financial_signals (effective_date);

-- 2) policy_signals
CREATE TABLE IF NOT EXISTS policy_signals (
  id SERIAL PRIMARY KEY,
  city TEXT,
  state TEXT,
  tax_incentive_flag BOOLEAN DEFAULT false,
  tax_incentive_score FLOAT,
  policy_support_score FLOAT,
  policy_notes TEXT,
  source_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE policy_signals
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS tax_incentive_flag BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS tax_incentive_score FLOAT,
  ADD COLUMN IF NOT EXISTS policy_support_score FLOAT,
  ADD COLUMN IF NOT EXISTS policy_notes TEXT,
  ADD COLUMN IF NOT EXISTS source_url TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_policy_signals_city_state ON policy_signals (city, state);
CREATE INDEX IF NOT EXISTS idx_policy_signals_support_score ON policy_signals (policy_support_score);

-- 3) corporate_signals
CREATE TABLE IF NOT EXISTS corporate_signals (
  id SERIAL PRIMARY KEY,
  corporate_entity_name TEXT,
  normalized_company_name TEXT UNIQUE,
  sbti_flag BOOLEAN DEFAULT false,
  leed_flag BOOLEAN DEFAULT false,
  esg_signal_score FLOAT,
  climate_risk_disclosure_score FLOAT,
  sec_source_url TEXT,
  sbti_source_url TEXT,
  leed_source_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE corporate_signals
  ADD COLUMN IF NOT EXISTS corporate_entity_name TEXT,
  ADD COLUMN IF NOT EXISTS normalized_company_name TEXT,
  ADD COLUMN IF NOT EXISTS sbti_flag BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS leed_flag BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS esg_signal_score FLOAT,
  ADD COLUMN IF NOT EXISTS climate_risk_disclosure_score FLOAT,
  ADD COLUMN IF NOT EXISTS sec_source_url TEXT,
  ADD COLUMN IF NOT EXISTS sbti_source_url TEXT,
  ADD COLUMN IF NOT EXISTS leed_source_url TEXT,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'corporate_signals_normalized_company_name_key'
      AND conrelid = 'corporate_signals'::regclass
  ) THEN
    ALTER TABLE corporate_signals
      ADD CONSTRAINT corporate_signals_normalized_company_name_key UNIQUE (normalized_company_name);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_corporate_signals_entity_name ON corporate_signals (corporate_entity_name);
CREATE INDEX IF NOT EXISTS idx_corporate_signals_esg_score ON corporate_signals (esg_signal_score);

-- 4) final_building_features
CREATE TABLE IF NOT EXISTS final_building_features (
  id SERIAL PRIMARY KEY,
  building_id INTEGER,
  city TEXT,
  source_region TEXT,
  corporate_entity_name TEXT,
  investment_analysis TEXT,
  roof_area_sqft FLOAT,
  annual_rainfall_inches FLOAT,
  water_rate_usd_per_kgal FLOAT,
  wastewater_rate_usd_per_kgal FLOAT,
  utility_cost_pressure_score FLOAT,
  flood_risk_score FLOAT,
  policy_support_score FLOAT,
  tax_incentive_score FLOAT,
  esg_signal_score FLOAT,
  climate_risk_disclosure_score FLOAT,
  estimated_capture_gal_per_year FLOAT,
  estimated_annual_savings_usd FLOAT,
  estimated_payback_years FLOAT,
  viability_score FLOAT,
  viability_tier TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE final_building_features
  ADD COLUMN IF NOT EXISTS building_id INTEGER,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS source_region TEXT,
  ADD COLUMN IF NOT EXISTS corporate_entity_name TEXT,
  ADD COLUMN IF NOT EXISTS investment_analysis TEXT,
  ADD COLUMN IF NOT EXISTS roof_area_sqft FLOAT,
  ADD COLUMN IF NOT EXISTS annual_rainfall_inches FLOAT,
  ADD COLUMN IF NOT EXISTS water_rate_usd_per_kgal FLOAT,
  ADD COLUMN IF NOT EXISTS wastewater_rate_usd_per_kgal FLOAT,
  ADD COLUMN IF NOT EXISTS utility_cost_pressure_score FLOAT,
  ADD COLUMN IF NOT EXISTS flood_risk_score FLOAT,
  ADD COLUMN IF NOT EXISTS policy_support_score FLOAT,
  ADD COLUMN IF NOT EXISTS tax_incentive_score FLOAT,
  ADD COLUMN IF NOT EXISTS esg_signal_score FLOAT,
  ADD COLUMN IF NOT EXISTS climate_risk_disclosure_score FLOAT,
  ADD COLUMN IF NOT EXISTS estimated_capture_gal_per_year FLOAT,
  ADD COLUMN IF NOT EXISTS estimated_annual_savings_usd FLOAT,
  ADD COLUMN IF NOT EXISTS estimated_payback_years FLOAT,
  ADD COLUMN IF NOT EXISTS viability_score FLOAT,
  ADD COLUMN IF NOT EXISTS viability_tier TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

-- Keep one feature row per building when building_id is available.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'final_building_features_building_id_key'
      AND conrelid = 'final_building_features'::regclass
  ) THEN
    ALTER TABLE final_building_features
      ADD CONSTRAINT final_building_features_building_id_key UNIQUE (building_id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_final_building_features_city ON final_building_features (city);
CREATE INDEX IF NOT EXISTS idx_final_building_features_region ON final_building_features (source_region);
CREATE INDEX IF NOT EXISTS idx_final_building_features_corporate_name ON final_building_features (corporate_entity_name);
CREATE INDEX IF NOT EXISTS idx_final_building_features_viability_score ON final_building_features (viability_score);
CREATE INDEX IF NOT EXISTS idx_final_building_features_viability_tier ON final_building_features (viability_tier);

COMMIT;
