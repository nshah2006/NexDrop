import json
import os
from dotenv import load_dotenv
from supabase import create_client, Client
from shapely.geometry import shape

load_dotenv('../.env')

DB_URL = os.getenv("SUPABASE_URL")
DB_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

CITY_CENTERS = {
    "Austin": (30.2672, -97.7431),
    "Dallas": (32.7767, -96.7970),
    "Fort Worth": (32.7555, -97.3308),
}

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
    if not DB_URL or not DB_KEY:
        print("Error: Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env")
        return

    print(f"Reading {json_file}...")
    with open(json_file, 'r', encoding='utf-8') as f:
        data = json.load(f)

    features = data.get('features', [])
    print(f"Found {len(features)} buildings to insert.")
    
    supabase: Client = create_client(DB_URL, DB_KEY)
    
    batch = []
    batched = 0
    total = len(features)
    
    for i, feature in enumerate(features):
        props = feature.get('properties', {})
        geometry = feature.get('geometry')

        if not geometry: continue

        geom = shape(geometry)
        lon = geom.centroid.x
        lat = geom.centroid.y

        gee_id = props.get('system:index', f"building_{i}")
        # Convert area_in_meters if they meant area_in_feet
        area = props.get('area_in_meters', 0) * 10.76391041671 
        confidence = props.get('confidence')
        full_code = props.get('full_plus_code')
        city = _classify_city(lat, lon)
        
        batch_obj = {
            'gee_id': gee_id,
            'area_in_feet': area,
            'confidence': confidence,
            'full_plus_code': full_code,
            'city': city,
            'longitude': lon,
            'latitude': lat,
            'longitude_latitude': {
                'type': 'Point',
                'coordinates': [lon, lat]
            },
            'footprint': geometry
        }
        
        batch.append(batch_obj)
        
        if len(batch) >= 100 or (i == total - 1):
            try:
                # Upsert cleanly via REST
                supabase.table('building_targets').upsert(batch, on_conflict='gee_id').execute()
                batched += len(batch)
                print(f"Inserted {batched}/{total} Geographic targets via REST API...")
                batch = []
            except Exception as e:
                print(f"Error inserting batch: {e}")
                batch = []

    print("Finished REST geographic import.")

if __name__ == "__main__":
    geojson_path = "Texas_Large_Buildings_Export.geojson"
    import_geojson_to_supabase(geojson_path)
