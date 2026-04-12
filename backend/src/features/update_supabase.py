import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent.parent))

import os
from dotenv import load_dotenv
from supabase import create_client, Client
from src.utils.normalize import normalize_city_name, to_float
import pandas as pd

# Load city rates natively using Pandas since build_features dictionary mapping changed
from src.config import FINANCIAL_PROCESSED_DIR

# Load env safely
env_path = str(Path(__file__).resolve().parent.parent.parent.parent / '.env')
load_dotenv(env_path)

DB_URL = os.getenv("SUPABASE_URL")
DB_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

def run():
    print("Starting stormwater feature sync!")
    city_rates = pd.read_csv(FINANCIAL_PROCESSED_DIR / "city_rates_clean.csv")
    fin_dict = city_rates.set_index("city").to_dict(orient="index")
    print("Loaded financial dictionary including stormwater rates:", list(fin_dict.keys()))
    
    supabase: Client = create_client(DB_URL, DB_KEY)
    
    buildings = []
    has_more = True
    page = 0
    while has_more:
        resp = supabase.table("building_targets").select("gee_id,city,area_in_feet").range(page*1000, (page+1)*1000 - 1).execute()
        if not resp.data: break
        buildings.extend(resp.data)
        if len(resp.data) < 1000: has_more = False
        page += 1
    
    print(f"Fetched {len(buildings)} buildings. Computing Annual Stormwater Fees...")
    
    batch = []
    batched = 0
    total = len(buildings)

    for b in buildings:
        raw_city = b.get('city')
        city = normalize_city_name(raw_city) or raw_city
        city_str = str(city).strip() if city else ""

        f_city = fin_dict.get(city_str, {})

        area_sqft = to_float(str(b.get('area_in_feet', 0))) or 0.0
        
        # New True Multiplier
        stormwater_rate = to_float(str(f_city.get('annual_stormwater_fee_per_sqft_usd', 0)))
        total_stormwater_annual_fee = area_sqft * stormwater_rate if stormwater_rate else None
        
        # 30% Tax Credit Potential based on $1.50/sqft base system cost or $50k floor
        system_cost_usd = max(50000.0, area_sqft * 1.5)
        tax_credit_potential_30pct = system_cost_usd * 0.30
        
        row = {
            "gee_id": b.get('gee_id'),
            "stormwater_fee_annual": round(total_stormwater_annual_fee, 2) if total_stormwater_annual_fee is not None else None,
            "tax_credit_potential_30pct": round(tax_credit_potential_30pct, 2)
        }

        clean_row = {k: v for k, v in row.items() if v is not None}

        if b.get('gee_id') and len(clean_row) > 1:
            batch.append(clean_row)
        
        if len(batch) >= 100 or (b == buildings[-1]):
            if batch:
                # Update specific stormwater column via upsert without destroying the rest of the metadata
                supabase.table('building_targets').upsert(batch, on_conflict='gee_id').execute()
                batched += len(batch)
                print(f"Uploaded and synced {batched}/{total} legitimate rows...")
                batch = []

    print("All True Stormwater markers successfully mapped!")
            
if __name__ == "__main__":
    run()
