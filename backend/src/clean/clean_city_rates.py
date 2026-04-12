"""Clean city-level utility rates into deterministic join-ready CSV output."""

import logging
import csv
from typing import Dict, List, Optional
from pathlib import Path

# Provide mocks of modules locally or try mapping to src.
import sys
sys.path.append(str(Path(__file__).resolve().parent.parent.parent))

from src.config import FINANCIAL_PROCESSED_DIR, FINANCIAL_RAW_DIR, ensure_data_directories
from src.utils.io import write_csv
from src.utils.normalize import normalize_city_name, normalize_rate_unit, to_float

RAW_FILE = "data/raw/financial/city_rates_raw.csv"

def convert_rate_to_usd_per_kgal(rate_value: object, unit: str) -> Optional[float]:
    value = to_float(rate_value)
    if value is None: return None
    if unit == "usd_per_kgal": return round(value, 6)
    if unit == "usd_per_gal": return round(value * 1000.0, 6)
    if unit == "usd_per_ccf": return round(value / 0.748052, 6)
    if unit == "usd_per_m3": return round(value / 0.264172, 6)
    return None

def clean_city_rates(rows):
    cleaned = []
    for row in rows:
        city = normalize_city_name(row.get("city"))
        water_unit = normalize_rate_unit(row.get("water_rate_unit"))
        wastewater_unit = normalize_rate_unit(row.get("wastewater_rate_unit"))
        water_rate = convert_rate_to_usd_per_kgal(row.get("water_rate_value"), water_unit)
        wastewater_rate = convert_rate_to_usd_per_kgal(row.get("wastewater_rate_value"), wastewater_unit)
        
        # New Stormwater attribute passed cleanly
        stormwater_fee_per_sqft = to_float(row.get("annual_stormwater_fee_per_sqft_usd")) or 0.0

        if city and water_rate:
            cleaned.append({
                "city": city,
                "water_rate_usd_per_kgal": water_rate,
                "wastewater_rate_usd_per_kgal": wastewater_rate,
                "combined_rate_usd_per_kgal": round(water_rate + wastewater_rate, 6),
                "annual_stormwater_fee_per_sqft_usd": stormwater_fee_per_sqft,
                "source_url": row.get("source_url", "").strip(),
                "effective_date": row.get("effective_date", "").strip(),
                "notes": row.get("notes", "").strip()
            })
            
    # Simple dedupe to keep latest
    deduped = {}
    for row in cleaned:
        c = row["city"]
        existing = deduped.get(c)
        if not existing or row["effective_date"] >= existing["effective_date"]:
            deduped[c] = row
            
    # Utility pressure score
    res = list(deduped.values())
    if res:
        minimum = min(r["combined_rate_usd_per_kgal"] for r in res)
        maximum = max(r["combined_rate_usd_per_kgal"] for r in res)
        spread = maximum - minimum
        for r in res:
            r["utility_cost_pressure_score"] = round((r["combined_rate_usd_per_kgal"] - minimum)/spread, 6) if spread else 0.5
    return res

def run():
    logging.basicConfig(level=logging.INFO)
    ensure_data_directories()
    raw_path = FINANCIAL_RAW_DIR / "city_rates_raw.csv"
    processed_path = FINANCIAL_PROCESSED_DIR / "city_rates_clean.csv"

    with raw_path.open("r", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))

    cleaned = clean_city_rates(rows)
    logging.info(f"Cleaned {len(cleaned)} city rates including stormwater fees.")
    
    out_cols = ["city", "water_rate_usd_per_kgal", "wastewater_rate_usd_per_kgal", 
               "combined_rate_usd_per_kgal", "annual_stormwater_fee_per_sqft_usd",
               "utility_cost_pressure_score", "source_url", "effective_date", "notes"]
    
    write_csv(processed_path, cleaned, out_cols)

if __name__ == "__main__":
    run()
