"""Clean regulatory policy signals into deterministic city/state-level CSV."""

from __future__ import annotations

import csv
import logging
from typing import Dict, List

from src.config import REGULATORY_PROCESSED_DIR, REGULATORY_RAW_DIR, ensure_data_directories
from src.utils.io import write_csv
from src.utils.normalize import normalize_city_name, normalize_state_name, normalize_text, to_bool

REQUIRED_COLUMNS = [
    "city",
    "state",
    "policy_type",
    "support_level",
    "incentive_flag",
    "incentive_description",
    "source_url",
    "notes",
]

SUPPORT_LEVEL_SCORES = {
    "none": 0.0,
    "low": 0.33,
    "medium": 0.66,
    "high": 1.0,
}


def map_support_level(level: object) -> float | None:
    """Map support level text to policy support score."""
    key = normalize_text(level)
    if not key:
        return None
    return SUPPORT_LEVEL_SCORES.get(key)


def parse_incentive_flag(value: object) -> bool:
    """Convert mixed incentive flag values to bool."""
    return to_bool(value, False)


def derive_tax_incentive_score(incentive_flag: bool) -> float:
    """Map incentive flag to simple tax incentive score."""
    return 1.0 if incentive_flag else 0.0


def validate_required_columns(fieldnames: List[str]) -> None:
    """Fail clearly when required raw columns are missing."""
    present = set(fieldnames)
    missing = [column for column in REQUIRED_COLUMNS if column not in present]
    if missing:
        raise ValueError(
            "Missing required columns in data/raw/regulatory/policy_signals_raw.csv: "
            + ", ".join(missing)
        )


def clean_policy_signals(rows: List[Dict[str, str]]) -> List[Dict[str, object]]:
    """Normalize policy records for downstream joins and scoring."""
    cleaned: List[Dict[str, object]] = []
    for index, row in enumerate(rows, start=1):
        city = normalize_city_name(row.get("city"))
        state = normalize_state_name(row.get("state"))
        if city is None or state is None:
            logging.warning(
                "Skipping row %s: unsupported city/state city='%s' state='%s'",
                index,
                row.get("city"),
                row.get("state"),
            )
            continue

        support_score = map_support_level(row.get("support_level"))
        if support_score is None:
            logging.warning(
                "Skipping row %s (%s, %s): unsupported support_level '%s'",
                index,
                city,
                state,
                row.get("support_level"),
            )
            continue

        incentive_flag = parse_incentive_flag(row.get("incentive_flag"))
        cleaned.append(
            {
                "city": city,
                "state": state,
                "policy_type": (row.get("policy_type") or "").strip(),
                "policy_support_score": support_score,
                "incentive_flag": incentive_flag,
                "tax_incentive_score": derive_tax_incentive_score(incentive_flag),
                "incentive_description": (row.get("incentive_description") or "").strip(),
                "source_url": (row.get("source_url") or "").strip(),
                "notes": (row.get("notes") or "").strip(),
            }
        )
    return cleaned


def run() -> None:
    """Load, validate, clean policy signals and write processed CSV output."""
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    ensure_data_directories()

    raw_path = REGULATORY_RAW_DIR / "policy_signals_raw.csv"
    processed_path = REGULATORY_PROCESSED_DIR / "policy_signals_clean.csv"

    with raw_path.open("r", encoding="utf-8", newline="") as file_handle:
        reader = csv.DictReader(file_handle)
        fieldnames = reader.fieldnames or []
        rows = list(reader)

    logging.info("Raw policy row count: %s", len(rows))
    validate_required_columns(fieldnames)

    cleaned_rows = clean_policy_signals(rows)
    logging.info("Cleaned policy row count: %s", len(cleaned_rows))

    output_columns = [
        "city",
        "state",
        "policy_type",
        "policy_support_score",
        "incentive_flag",
        "tax_incentive_score",
        "incentive_description",
        "source_url",
        "notes",
    ]
    write_csv(processed_path, cleaned_rows, output_columns)
    logging.info("Saved cleaned policy signals to %s", processed_path)


if __name__ == "__main__":
    run()
