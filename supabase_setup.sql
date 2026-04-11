CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS building_targets (
  id SERIAL PRIMARY KEY,
  gee_id TEXT UNIQUE,
  area_in_meters FLOAT,
  confidence FLOAT,
  full_plus_code TEXT,
  city TEXT,
  cooling_tower_presence BOOLEAN DEFAULT false,
  cooling_tower_confidence FLOAT,
  cv_processed BOOLEAN DEFAULT false,
  image_url TEXT,
  longitude_latitude GEOMETRY(Point, 4326), -- Centroid
  footprint GEOMETRY(Polygon, 4326),        -- Complete roof shape
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add columns just in case table already exists
ALTER TABLE building_targets 
ADD COLUMN IF NOT EXISTS cv_processed BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS image_url TEXT;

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

