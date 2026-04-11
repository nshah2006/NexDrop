"""Ingest city-level utility and rate signals for RainTwin scoring."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Dict, List

from src.config import FINANCIAL_RAW_DIR, ensure_data_directories
from src.utils.io import write_json


def fetch_city_rate_records() -> List[Dict[str, object]]:
    """Fetch city utility-rate records from upstream source."""
    # TODO: Replace with real API/data source integration.
    return [
        {"city": "Austin", "water_rate_usd_per_1000gal": 7.25},
        {"city": "Dallas", "water_rate_usd_per_1000gal": 6.8},
        {"city": "Fort Worth", "water_rate_usd_per_1000gal": 6.55},
    ]


def run() -> None:
    """Run city-rates ingestion and store raw artifact."""
    ensure_data_directories()
    payload = {
        "source": "city_rate_placeholder",
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "records": fetch_city_rate_records(),
    }
    output_path = FINANCIAL_RAW_DIR / "city_rates_raw.json"
    write_json(output_path, payload)
    print(f"Saved raw city rates to {output_path}")


if __name__ == "__main__":
    run()
