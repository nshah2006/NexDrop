"""Ingest regulatory and policy signals for target Texas cities."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Dict, List

from src.config import REGULATORY_RAW_DIR, ensure_data_directories
from src.utils.io import write_json


def fetch_policy_records() -> List[Dict[str, object]]:
    """Fetch policy-signal records from municipal/state sources."""
    # TODO: Connect to permitting, drought-stage, and incentive sources.
    return [
        {"city": "Austin", "drought_stage": 1, "rebate_program_active": True},
        {"city": "Dallas", "drought_stage": 0, "rebate_program_active": True},
        {"city": "Fort Worth", "drought_stage": 1, "rebate_program_active": False},
    ]


def run() -> None:
    """Run policy-signal ingestion and store raw artifact."""
    ensure_data_directories()
    payload = {
        "source": "policy_signal_placeholder",
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "records": fetch_policy_records(),
    }
    output_path = REGULATORY_RAW_DIR / "policy_signals_raw.json"
    write_json(output_path, payload)
    print(f"Saved raw policy signals to {output_path}")


if __name__ == "__main__":
    run()
