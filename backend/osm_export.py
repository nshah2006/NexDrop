import requests
import json
import geopandas as gpd
from shapely.geometry import Polygon
import os

# Overpass API endpoint
OVERPASS_URL = "http://overpass-api.de/api/interpreter"

CITY_CENTERS = {
    "Austin": (30.2672, -97.7431),
    "Dallas": (32.7767, -96.7970),
    "Fort Worth": (32.7555, -97.3308),
}


def classify_city(latitude, longitude):
    best_city = None
    best_score = None
    for city, (city_lat, city_lon) in CITY_CENTERS.items():
        score = (latitude - city_lat) ** 2 + (longitude - city_lon) ** 2
        if best_score is None or score < best_score:
            best_score = score
            best_city = city
    return best_city

def get_large_buildings_osm():
    print("Querying OSM for massive buildings (Warehouse/Industrial size) around Dallas and Austin...")
    
    # We use a bounding box approach for commercial/industrial zones where >100k sq ft buildings exist.
    # Dallas Area Bounding Box (Roughly Downtown to DFW Airport)
    # Austin Area Bounding Box (Roughly Central to North Austin Industrial)
    
    # In Overpass, we can filter for buildings tagged with industrial/commercial/warehouse 
    # to avoid downloading 500,000 residential homes, making the query lightning fast!
    overpass_query = """
    [out:json][timeout:180];
    (
      way["building"="industrial"](32.6,-97.5,33.0,-96.6); // DFW ind
      way["building"="warehouse"](32.6,-97.5,33.0,-96.6);  // DFW wh
      way["building"="commercial"](32.6,-97.5,33.0,-96.6); // DFW comm
      
      way["building"="industrial"](30.1,-97.9,30.5,-97.6); // Austin ind
      way["building"="warehouse"](30.1,-97.9,30.5,-97.6);  // Austin wh
      way["building"="commercial"](30.1,-97.9,30.5,-97.6); // Austin comm
    );
    out geom;
    """
    
    print("Executing query (takes ~15 seconds)...")
    response = requests.post(OVERPASS_URL, data={'data': overpass_query})
    
    if response.status_code != 200:
        print(f"Error querying OSM: {response.text}")
        return
        
    data = response.json()
    elements = data.get('elements', [])
    print(f"Fetched {len(elements)} industrial/warehouse polygons. Filtering for >100k sq ft...")
    
    features = []
    for i, el in enumerate(elements):
        geom = el.get('geometry')
        if not geom: continue

        tags = el.get('tags', {})
        industry = tags.get('building')
        
        # Build coordinates ring
        coordinates = [[node['lon'], node['lat']] for node in geom]
        if coordinates[0] != coordinates[-1]:
            coordinates.append(coordinates[0])
            
        # Create a Shapely Polygon to calculate rough area in square meters
        poly = Polygon(coordinates)
        
        # GeoPandas handles accurate projection area math (EPSG:4326 to a meters projection EPSG:3857)
        gdf = gpd.GeoDataFrame(index=[0], crs='epsg:4326', geometry=[poly])
        area_meters = gdf.to_crs('epsg:3857').area.iloc[0]
        area_feet = area_meters * 10.76391041671

        centroid = poly.centroid
        city = classify_city(float(centroid.y), float(centroid.x))
        
        # Only keep buildings > 100,000 square feet
        if area_feet > 100000:
            feature = {
                "type": "Feature",
                "properties": {
                    "system:index": f"osm-{el.get('id', i)}",
                    "area_in_feet": float(area_feet), 
                    "confidence": 1.0, 
                    "full_plus_code": "OSM_Industrial_Zone",
                    "industry": industry,
                    "city": city,
                },
                "geometry": {
                    "type": "Polygon",
                    "coordinates": [coordinates]
                }
            }
            features.append(feature)
        
    geojson = {
        "type": "FeatureCollection",
        "features": features
    }
    
    file_name = 'Texas_Large_Buildings_Export.geojson'
    with open(file_name, 'w') as f:
        json.dump(geojson, f)
        
    print(f"Success! Filtered down to {len(features)} massive 100k+ sq ft buildings.")
    print(f"Saved strictly to {file_name}!")
    print("Run `python import_to_supabase.py` next!")

if __name__ == "__main__":
    get_large_buildings_osm()
