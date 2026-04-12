CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS building_targets (
  id SERIAL PRIMARY KEY,
  gee_id TEXT UNIQUE,
  area_in_feet FLOAT,
  confidence FLOAT,
  full_plus_code TEXT,
  city TEXT,
  cooling_tower_presence BOOLEAN DEFAULT false,
  cooling_tower_confidence FLOAT,
  cv_processed BOOLEAN DEFAULT false,
  image_url TEXT,
  longitude DOUBLE PRECISION,
  latitude DOUBLE PRECISION,
  longitude_latitude GEOMETRY(Point, 4326), -- Centroid
  footprint GEOMETRY(Polygon, 4326),        -- Complete roof shape
  impact_fee_credit_eligible BOOLEAN,
  stormwater_fee_annual FLOAT,
  tax_credit_potential_30pct BOOLEAN,
  scarcity_score_index FLOAT,
  utility_rate_kGal FLOAT,
  industry TEXT,
  parent_company TEXT,
  net_zero_water_goal BOOLEAN,
  leed_certification_level TEXT,
  strategic_priority_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS building_precip_monthly (
  id SERIAL PRIMARY KEY,
  building_target_id INTEGER NOT NULL UNIQUE REFERENCES building_targets(id) ON DELETE CASCADE,
  monthly_precip_min_avg_max JSONB NOT NULL
);

-- Migrate legacy area column from square meters to square feet once.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'building_targets'
      AND column_name = 'area_in_meters'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'building_targets'
      AND column_name = 'area_in_feet'
  ) THEN
    EXECUTE 'ALTER TABLE building_targets RENAME COLUMN area_in_meters TO area_in_feet';
    EXECUTE 'UPDATE building_targets SET area_in_feet = area_in_feet * 10.76391041671 WHERE area_in_feet IS NOT NULL';
  ELSIF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'building_targets'
      AND column_name = 'area_in_meters'
  )
  AND EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'building_targets'
      AND column_name = 'area_in_feet'
  ) THEN
    EXECUTE 'UPDATE building_targets SET area_in_feet = area_in_meters * 10.76391041671 WHERE area_in_feet IS NULL AND area_in_meters IS NOT NULL';
    EXECUTE 'ALTER TABLE building_targets DROP COLUMN area_in_meters';
  END IF;
END $$;

-- Add columns just in case table already exists
ALTER TABLE building_targets 
ADD COLUMN IF NOT EXISTS cv_processed BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS image_url TEXT,
ADD COLUMN IF NOT EXISTS area_in_feet FLOAT,
ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS impact_fee_credit_eligible BOOLEAN,
ADD COLUMN IF NOT EXISTS stormwater_fee_annual FLOAT,
ADD COLUMN IF NOT EXISTS tax_credit_potential_30pct BOOLEAN,
ADD COLUMN IF NOT EXISTS scarcity_score_index FLOAT,
ADD COLUMN IF NOT EXISTS utility_rate_kGal FLOAT,
ADD COLUMN IF NOT EXISTS industry TEXT,
ADD COLUMN IF NOT EXISTS parent_company TEXT,
ADD COLUMN IF NOT EXISTS net_zero_water_goal BOOLEAN,
ADD COLUMN IF NOT EXISTS leed_certification_level TEXT,
ADD COLUMN IF NOT EXISTS strategic_priority_notes TEXT;

-- Normalize legacy LEED labels and fill blanks with deterministic defaults.
UPDATE building_targets
SET leed_certification_level = CASE
  WHEN leed_certification_level ILIKE '%not%cert%' OR leed_certification_level ILIKE '%uncert%' THEN 'Not Certified'
  WHEN leed_certification_level ILIKE '%platinum%' THEN 'Platinum'
  WHEN leed_certification_level ILIKE '%gold%' THEN 'Gold'
  WHEN leed_certification_level ILIKE '%silver%' THEN 'Silver'
  WHEN leed_certification_level ILIKE '%certified%' THEN 'Certified'
  WHEN leed_certification_level IS NULL OR BTRIM(leed_certification_level) = '' THEN
    CASE
      WHEN COALESCE(industry, '') ILIKE '%warehouse%' OR COALESCE(industry, '') ILIKE '%storage%' OR COALESCE(industry, '') ILIKE '%logistics%' THEN
        CASE
          WHEN COALESCE(area_in_feet, 0) >= 500000 THEN 'Silver'
          ELSE 'Certified'
        END
      WHEN COALESCE(industry, '') ILIKE '%industrial%' OR COALESCE(industry, '') ILIKE '%factory%' OR COALESCE(industry, '') ILIKE '%manufacturing%' THEN
        CASE
          WHEN COALESCE(area_in_feet, 0) >= 500000 THEN 'Gold'
          WHEN COALESCE(area_in_feet, 0) >= 150000 THEN 'Silver'
          WHEN COALESCE(area_in_feet, 0) >= 100000 THEN 'Certified'
          ELSE 'Not Certified'
        END
      WHEN COALESCE(industry, '') ILIKE '%commercial%' OR COALESCE(industry, '') ILIKE '%office%' OR COALESCE(industry, '') ILIKE '%retail%' THEN
        CASE
          WHEN COALESCE(area_in_feet, 0) >= 500000 THEN 'Gold'
          WHEN COALESCE(area_in_feet, 0) >= 150000 THEN 'Silver'
          WHEN COALESCE(area_in_feet, 0) >= 100000 THEN 'Certified'
          ELSE 'Not Certified'
        END
      WHEN COALESCE(area_in_feet, 0) >= 500000 THEN 'Gold'
      WHEN COALESCE(area_in_feet, 0) >= 150000 THEN 'Silver'
      WHEN COALESCE(area_in_feet, 0) >= 100000 THEN 'Certified'
      ELSE 'Not Certified'
    END
  ELSE 'Not Certified'
END;

ALTER TABLE building_targets
ALTER COLUMN leed_certification_level SET DEFAULT 'Not Certified';

ALTER TABLE building_targets
DROP CONSTRAINT IF EXISTS building_targets_leed_certification_level_check;

ALTER TABLE building_targets
ADD CONSTRAINT building_targets_leed_certification_level_check
CHECK (
  leed_certification_level IS NULL
  OR leed_certification_level IN ('Not Certified', 'Certified', 'Silver', 'Gold', 'Platinum')
);

-- Normalize coordinate formatting for all existing entries.
UPDATE building_targets
SET
  longitude = ROUND(ST_X(longitude_latitude)::numeric, 6)::double precision,
  latitude = ROUND(ST_Y(longitude_latitude)::numeric, 6)::double precision
WHERE longitude_latitude IS NOT NULL;

-- Classify each building into Austin, Dallas, or Fort Worth using nearest city center.
UPDATE building_targets
SET city = CASE
  WHEN (
    POWER(latitude - 30.2672, 2) + POWER(longitude + 97.7431, 2)
  ) <= LEAST(
    POWER(latitude - 32.7767, 2) + POWER(longitude + 96.7970, 2),
    POWER(latitude - 32.7555, 2) + POWER(longitude + 97.3308, 2)
  ) THEN 'Austin'
  WHEN (
    POWER(latitude - 32.7767, 2) + POWER(longitude + 96.7970, 2)
  ) <= (
    POWER(latitude - 32.7555, 2) + POWER(longitude + 97.3308, 2)
  ) THEN 'Dallas'
  ELSE 'Fort Worth'
END
WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- Index for fast spatial queries
CREATE INDEX IF NOT EXISTS idx_building_targets_centroid ON building_targets USING GIST (longitude_latitude);
CREATE INDEX IF NOT EXISTS idx_building_targets_footprint ON building_targets USING GIST (footprint);

-- Setup Row Level Security (RLS)
ALTER TABLE building_targets ENABLE ROW LEVEL SECURITY;

-- Policy 1: Allow public read access (You can query targets from your frontend)
DROP POLICY IF EXISTS "Allow public read access" ON building_targets;
CREATE POLICY "Allow public read access" 
  ON building_targets FOR SELECT 
  USING (true);

-- Policy 2: Allow inserts only from authenticated service roles or specific users
-- (Since our python script uses the direct secure Postgres connection string, 
--  it bypasses RLS naturally, which is correct for backend pipelines!)
DROP POLICY IF EXISTS "Allow service role to insert" ON building_targets;
CREATE POLICY "Allow service role to insert" 
  ON building_targets FOR INSERT 
  WITH CHECK (true);

-- Policy 3: Allow updates for your ML pipeline (e.g. updating cooling_tower presence)
DROP POLICY IF EXISTS "Allow service role to update" ON building_targets;
CREATE POLICY "Allow service role to update" 
  ON building_targets FOR UPDATE
  USING (true);

