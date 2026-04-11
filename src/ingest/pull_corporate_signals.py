"""Ingest corporate sustainability and operations signals."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Dict, List

from src.config import CORPORATE_RAW_DIR, ensure_data_directories
from src.utils.io import write_json


def fetch_corporate_records() -> List[Dict[str, object]]:
    """Fetch corporate data from disclosures or enrichment providers."""
    # TODO: Add SEC filing parsing and enterprise profile connectors.
    return [
        {"company": "Acme Logistics", "esg_score": 71.2, "water_disclosure": True},
        {"company": "Metro Foods", "esg_score": 66.4, "water_disclosure": False},
        {"company": "Lone Star Industrial", "esg_score": 74.1, "water_disclosure": True},
    ]


def run() -> None:
    """Run corporate-signal ingestion and store raw artifact."""
    ensure_data_directories()
    payload = {
        "source": "corporate_signal_placeholder",
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "records": fetch_corporate_records(),
    }
    output_path = CORPORATE_RAW_DIR / "corporate_signals_raw.json"
    write_json(output_path, payload)
    print(f"Saved raw corporate signals to {output_path}")


if __name__ == "__main__":
    run()
