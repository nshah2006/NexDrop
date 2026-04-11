import ee
import ee.batch
import os
from dotenv import load_dotenv

load_dotenv()
EE_PROJECT_ID = os.getenv("EE_PROJECT_ID")

# Initialize Google Earth Engine
try:
    if EE_PROJECT_ID:
        ee.Initialize(project=EE_PROJECT_ID)
    else:
        print("Warning: EE_PROJECT_ID is not set in .env. Attempting default initialization...")
        ee.Initialize()
except Exception as e:
    print(f"Initialization failed: {e}")
    print("Attempting to authenticate...")
    ee.Authenticate()
    if EE_PROJECT_ID:
        ee.Initialize(project=EE_PROJECT_ID)
    else:
        print("Please add EE_PROJECT_ID=your-google-cloud-project-id to your .env file.")
        raise

def export_buildings_to_drive():
    # 1. Define your areas of interest (AOIs)
    # Using TIGER/2018/Places for Dallas and Austin boundaries
    dallas_boundary = ee.FeatureCollection("TIGER/2018/Places").filter(ee.Filter.eq('NAME', 'Dallas'))
    austin_boundary = ee.FeatureCollection("TIGER/2018/Places").filter(ee.Filter.eq('NAME', 'Austin'))
    texas_cities = dallas_boundary.merge(austin_boundary)

    # 2. Load the Open Buildings V3 dataset
    buildings = ee.FeatureCollection('GOOGLE/Research/open-buildings/v3/polygons')

    # 3. Filter by size (>9290 sqm appx 100k sqft) and high confidence (>0.75)
    # Also restrict to the Texas cities bounds to optimize query
    large_buildings = buildings \
        .filterBounds(texas_cities) \
        .filter(ee.Filter.gt('area_in_meters', 9290)) \
        .filter(ee.Filter.gt('confidence', 0.75))

    # To get the accurate 'city', we can do a spatial join, but an easier way for now 
    # is to export as GeoJSON which contains the location and geometry.

    print("Starting export to Google Drive... This might take a few minutes depending on GEE.")
    
    # Export as GeoJSON to get the actual MultiPolygons and Properties easily
    task = ee.batch.Export.table.toDrive(
        collection=large_buildings,
        description='Texas_Large_Buildings_Export',
        fileFormat='GeoJSON'
    )
    task.start()

    print("Task started! Check your Google account's Earth Engine Code Editor Tasks tab (https://code.earthengine.google.com/tasks) or Google Drive directly.")
    print("Once downloaded, place 'Texas_Large_Buildings_Export.geojson' in this directory and run `import_to_supabase.py`")

if __name__ == "__main__":
    export_buildings_to_drive()
