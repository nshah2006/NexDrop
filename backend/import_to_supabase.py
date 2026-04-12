import psycopg2
import json
import os
from urllib.parse import quote, urlparse
from dotenv import load_dotenv
from shapely.geometry import shape

# Load connection string from .env file
load_dotenv()

DB_URL = os.getenv("SUPABASE_DB_URL")

CITY_CENTERS = {
    "Austin": (30.2672, -97.7431),
    "Dallas": (32.7767, -96.7970),
    "Fort Worth": (32.7555, -97.3308),
}


def _masked_db_url(db_url):
    try:
        parsed = urlparse(db_url)
        user = parsed.username or "<missing-user>"
        host = parsed.hostname or "<missing-host>"
        port = parsed.port or "<missing-port>"
        dbname = parsed.path.lstrip("/") or "<missing-db>"
        return f"postgresql://{user}:***@{host}:{port}/{dbname}"
    except Exception:
        return "<invalid-url>"


def _connect_supabase():
    if not DB_URL:
        raise RuntimeError("Please set SUPABASE_DB_URL in your .env file")

    try:
        return psycopg2.connect(DB_URL, connect_timeout=10)
    except psycopg2.OperationalError as e:
        err_msg = str(e)
        parsed = urlparse(DB_URL)

        print("Connection preflight failed.")
        print(f"SUPABASE_DB_URL (masked): {_masked_db_url(DB_URL)}")

        if "Tenant or user not found" in err_msg:
            print("The Supabase pooler could not map your tenant/user.")
            print("Copy the exact DB connection string from Supabase Dashboard > Project Settings > Database > Connection string.")
            print("Do not hand-edit the pooler host, username, or project ref.")
            print(f"Parsed username: {parsed.username}")
            print(f"Parsed host: {parsed.hostname}")
            print("If your DB password has reserved URL characters (for example @, /, :, #, ?), URL-encode it.")
            if parsed.password:
                print(f"URL-encoded password example: {quote(parsed.password, safe='')}")
        elif "password authentication failed" in err_msg:
            print("The DB password appears incorrect. Reset your Supabase DB password and update SUPABASE_DB_URL.")
        elif "could not translate host name" in err_msg:
            print("The DB host is not resolvable from this machine. Verify the host in your connection string.")

        raise


def _ensure_target_table_exists(cur):
    cur.execute("SELECT to_regclass('public.building_targets');")
    table_name = cur.fetchone()[0]
    if table_name is None:
        raise RuntimeError(
            "Table public.building_targets does not exist. Run python run_setup_sql.py first."
        )


def _classify_city(latitude, longitude):
    best_city = None
    best_score = None
    for city, (city_lat, city_lon) in CITY_CENTERS.items():
        score = (latitude - city_lat) ** 2 + (longitude - city_lon) ** 2
        if best_score is None or score < best_score:
            best_score = score
            best_city = city
    return best_city

def import_geojson_to_supabase(json_file):
    if not DB_URL:
        print("Error: Please set your SUPABASE_DB_URL in your .env file")
        return

    # Load GeoJSON from exported GEE file
    print(f"Reading {json_file}...")
    try:
        with open(json_file, 'r') as f:
            data = json.load(f)
    except FileNotFoundError:
        print(f"File not found: {json_file}. Have you downloaded it from Google Drive yet?")
        return

    features = data.get('features', [])
    print(f"Found {len(features)} buildings to insert.")

    # Connect to Supabase postgres
    print("Connecting to Supabase PostgreSQL...")
    try:
        conn = _connect_supabase()
    except Exception as e:
        print(f"Error connecting to database: {e}")
        return

    cur = conn.cursor()
    try:
        _ensure_target_table_exists(cur)
    except Exception as e:
        print(f"Schema preflight failed: {e}")
        cur.close()
        conn.close()
        return

    insert_query = """
        INSERT INTO building_targets (
            gee_id, 
            area_in_feet, 
            confidence, 
            full_plus_code,
            city,
            cooling_tower_presence,
            cooling_tower_confidence,
            cv_processed,
            image_url,
            longitude,
            latitude,
            longitude_latitude,
            footprint,
            impact_fee_credit_eligible,
            stormwater_fee_annual,
            tax_credit_potential_30pct,
            scarcity_score_index,
            utility_rate_kGal,
            industry,
            parent_company,
            net_zero_water_goal,
            leed_certification_level,
            strategic_priority_notes
        )
        VALUES (
            %s, %s, %s, %s, %s,
            %s, %s,
            %s, %s,
            %s, %s,
            ST_SetSRID(ST_MakePoint(%s, %s), 4326),
            ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326),
            %s, %s, %s, %s, %s, %s, %s, %s, %s, %s
        )
        ON CONFLICT (gee_id) DO UPDATE
        SET
            area_in_feet = COALESCE(EXCLUDED.area_in_feet, building_targets.area_in_feet),
            longitude = COALESCE(EXCLUDED.longitude, building_targets.longitude),
            latitude = COALESCE(EXCLUDED.latitude, building_targets.latitude),
            longitude_latitude = COALESCE(EXCLUDED.longitude_latitude, building_targets.longitude_latitude),
            city = COALESCE(EXCLUDED.city, building_targets.city),
            industry = COALESCE(EXCLUDED.industry, building_targets.industry);
    """

    for i, feature in enumerate(features):
        props = feature.get('properties', {})
        geometry = feature.get('geometry') # A polygon or multipolygon
        
        if not geometry: continue
        
        confidence = props.get('confidence')
        area_feet = props.get('area_in_feet')
        if area_feet is None:
            legacy_area_meters = props.get('area_in_meters')
            if legacy_area_meters is not None:
                area_feet = legacy_area_meters * 10.76391041671
        plus_code = props.get('full_plus_code')
        gee_id = props.get('system:index', str(i))

        centroid = shape(geometry).centroid
        longitude = round(float(centroid.x), 6)
        latitude = round(float(centroid.y), 6)
        city = props.get('city') or _classify_city(latitude, longitude)
        
        # Open Buildings V3 doesn't natively have cooling towers.
        cooling_tower_presence = None
        cooling_tower_confidence = None
        
        # New columns for CV Tracking
        cv_processed = False
        image_url = None

        # Enrichment fields populated later by policy, utility, and account-research pipelines.
        impact_fee_credit_eligible = None
        stormwater_fee_annual = None
        tax_credit_potential_30pct = None
        scarcity_score_index = None
        utility_rate_kGal = None
        industry = props.get('industry')
        parent_company = None
        net_zero_water_goal = None
        leed_certification_level = None
        strategic_priority_notes = None
            
        geom_str = json.dumps(geometry)
        
        try:
            cur.execute(insert_query, (
                gee_id,
                area_feet,
                confidence,
                plus_code,
                city,
                cooling_tower_presence,
                cooling_tower_confidence,
                cv_processed,
                image_url,
                longitude,
                latitude,
                longitude,
                latitude,
                geom_str,
                impact_fee_credit_eligible,
                stormwater_fee_annual,
                tax_credit_potential_30pct,
                scarcity_score_index,
                utility_rate_kGal,
                industry,
                parent_company,
                net_zero_water_goal,
                leed_certification_level,
                strategic_priority_notes
            ))
            
            if i > 0 and i % 500 == 0:
                print(f"Inserted {i} records...")
                conn.commit()
        except Exception as e:
            print(f"Error on {gee_id}: {e}")
            conn.rollback()

    conn.commit()
    cur.close()
    conn.close()
    print("Done! Data successfully inserted into Supabase.")

if __name__ == "__main__":
    import_geojson_to_supabase('Texas_Large_Buildings_Export.geojson')
