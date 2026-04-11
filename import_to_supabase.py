import psycopg2
import json
import os
from dotenv import load_dotenv

# Load connection string from .env file
load_dotenv()

DB_URL = os.getenv("SUPABASE_DB_URL")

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
    conn = psycopg2.connect(DB_URL)
    cur = conn.cursor()

    insert_query = """
        INSERT INTO building_targets (
            gee_id, 
            area_in_meters, 
            confidence, 
            full_plus_code,
            cooling_tower_presence,
            cooling_tower_confidence,
            cv_processed,
            image_url,
            longitude_latitude,
            footprint
        )
        VALUES (
            %s, %s, %s, %s,
            %s, %s,
            %s, %s,
            ST_Centroid(ST_GeomFromGeoJSON(%s)),
            ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326)
        )
        ON CONFLICT (gee_id) DO NOTHING;
    """

    for i, feature in enumerate(features):
        props = feature.get('properties', {})
        geometry = feature.get('geometry') # A polygon or multipolygon
        
        if not geometry: continue
        
        confidence = props.get('confidence')
        area_meters = props.get('area_in_meters')
        plus_code = props.get('full_plus_code')
        gee_id = props.get('system:index', str(i))
        
        # Open Buildings V3 doesn't natively have cooling towers.
        cooling_tower_presence = None
        cooling_tower_confidence = None
        
        # New columns for CV Tracking
        cv_processed = False
        image_url = None
            
        geom_str = json.dumps(geometry)
        
        try:
            cur.execute(insert_query, (
                gee_id,
                area_meters,
                confidence,
                plus_code,
                cooling_tower_presence,
                cooling_tower_confidence,
                cv_processed,
                image_url,
                geom_str,
                geom_str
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
