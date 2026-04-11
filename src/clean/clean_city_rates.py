"""Clean city-level utility rates into deterministic join-ready CSV output."""

from __future__ import annotations

import logging
import csv
from typing import Dict, List, Optional

from src.config import FINANCIAL_PROCESSED_DIR, FINANCIAL_RAW_DIR, ensure_data_directories
from src.utils.io import write_csv
from src.utils.normalize import normalize_city_name, normalize_rate_unit, to_float

RAW_FILE = "data/raw/financial/city_rates_raw.csv"
SOURCE_GUIDANCE = (
    "Populate from official municipal utility rate schedules for Austin, Dallas, and Fort Worth "
    "(city water utility pages / published rate sheets)."
)
REQUIRED_COLUMNS = [
    "city",
    "water_rate_unit",
    "water_rate_value",
    "wastewater_rate_unit",
    "wastewater_rate_value",
    "source_url",
    "effective_date",
    "notes",
]
TARGET_CITIES = ("Austin", "Dallas", "Fort Worth")


def convert_rate_to_usd_per_kgal(rate_value: object, unit: str) -> Optional[float]:
    """Convert a utility rate from supported unit to USD per kgal."""
    value = to_float(rate_value)
    if value is None:
        return None

    if unit == "usd_per_kgal":
        return round(value, 6)
    if unit == "usd_per_gal":
        return round(value * 1000.0, 6)
    if unit == "usd_per_ccf":
        # 1 CCF/HCF = 748.052 gallons = 0.748052 kgal.
        return round(value / 0.748052, 6)
    if unit == "usd_per_m3":
        # 1 m3 = 264.172 gallons = 0.264172 kgal.
        return round(value / 0.264172, 6)
    if unit == "usd_per_mgal":
        # 1 million gallons = 1000 kgal.
        return round(value / 1000.0, 6)
    return None


def validate_required_columns(fieldnames: List[str]) -> None:
    """Ensure required raw input columns exist."""
    present = set(fieldnames)
    missing = [column for column in REQUIRED_COLUMNS if column not in present]
    if missing:
        raise ValueError(
            f"Missing required columns in {RAW_FILE}: {', '.join(missing)}. "
            f"Expected columns: {', '.join(REQUIRED_COLUMNS)}. "
            f"Source guidance: {SOURCE_GUIDANCE}"
        )


def validate_non_empty_rows(rows: List[Dict[str, str]]) -> None:
    """Fail fast when raw CSV has headers only and no data rows."""
    if rows:
        return
    raise ValueError(
        f"{RAW_FILE} has headers only and no data rows. "
        f"Expected columns: {', '.join(REQUIRED_COLUMNS)}. "
        f"Source guidance: {SOURCE_GUIDANCE}"
    )


def add_utility_cost_pressure_scores(cleaned_rows: List[Dict[str, object]]) -> List[Dict[str, object]]:
    """Attach min-max utility cost pressure scores on a 0-1 scale."""
    if not cleaned_rows:
        return cleaned_rows

    combined_rates = [float(row["combined_rate_usd_per_kgal"]) for row in cleaned_rows]
    minimum = min(combined_rates)
    maximum = max(combined_rates)
    spread = maximum - minimum

    for row in cleaned_rows:
        combined = float(row["combined_rate_usd_per_kgal"])
        if spread == 0:
            score = 0.5
        else:
            score = (combined - minimum) / spread
        row["utility_cost_pressure_score"] = round(score, 6)
    return cleaned_rows


def _dedupe_keep_latest_by_city(rows: List[Dict[str, object]]) -> List[Dict[str, object]]:
    """Keep a single deterministic row per city (latest effective_date, then row order)."""
    deduped: Dict[str, Dict[str, object]] = {}
    for row in rows:
        city = str(row["city"])
        existing = deduped.get(city)
        if existing is None or str(row.get("effective_date", "")) >= str(
            existing.get("effective_date", "")
        ):
            deduped[city] = row
    ordered = [deduped[city] for city in TARGET_CITIES if city in deduped]
    return ordered


def clean_city_rates(rows: List[Dict[str, str]]) -> List[Dict[str, object]]:
    """Clean raw city-rate rows and return canonical city-level records."""
    cleaned: List[Dict[str, object]] = []
    for index, row in enumerate(rows, start=1):
        city = normalize_city_name(row.get("city"))
        if city is None:
            logging.warning("Skipping row %s: unsupported city '%s'", index, row.get("city"))
            continue

        water_unit = normalize_rate_unit(row.get("water_rate_unit"))
        wastewater_unit = normalize_rate_unit(row.get("wastewater_rate_unit"))
        if water_unit is None or wastewater_unit is None:
            logging.warning(
                "Skipping row %s (%s): unsupported unit(s) water='%s' wastewater='%s'",
                index,
                city,
                row.get("water_rate_unit"),
                row.get("wastewater_rate_unit"),
            )
            continue

        water_rate = convert_rate_to_usd_per_kgal(row.get("water_rate_value"), water_unit)
        wastewater_rate = convert_rate_to_usd_per_kgal(
            row.get("wastewater_rate_value"), wastewater_unit
        )
        if water_rate is None or wastewater_rate is None:
            logging.warning("Skipping row %s (%s): invalid numeric rate values", index, city)
            continue

        combined_rate = round(water_rate + wastewater_rate, 6)
        cleaned.append(
            {
                "city": city,
                "water_rate_usd_per_kgal": water_rate,
                "wastewater_rate_usd_per_kgal": wastewater_rate,
                "combined_rate_usd_per_kgal": combined_rate,
                "source_url": (row.get("source_url") or "").strip(),
                "effective_date": (row.get("effective_date") or "").strip(),
                "notes": (row.get("notes") or "").strip(),
            }
        )

    deduped = _dedupe_keep_latest_by_city(cleaned)
    missing_cities = [city for city in TARGET_CITIES if city not in {row["city"] for row in deduped}]
    if missing_cities:
        logging.warning("Missing cleaned rows for cities: %s", ", ".join(missing_cities))

    return add_utility_cost_pressure_scores(deduped)


def run() -> None:
    """Load, validate, clean city rates and write processed CSV output."""
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    ensure_data_directories()

    raw_path = FINANCIAL_RAW_DIR / "city_rates_raw.csv"
    processed_path = FINANCIAL_PROCESSED_DIR / "city_rates_clean.csv"

    with raw_path.open("r", encoding="utf-8", newline="") as file_handle:
        reader = csv.DictReader(file_handle)
        fieldnames = reader.fieldnames or []
        rows = list(reader)

    logging.info("Raw city-rate row count: %s", len(rows))
    validate_required_columns(fieldnames)
    validate_non_empty_rows(rows)

    cleaned_rows = clean_city_rates(rows)
    logging.info("Cleaned city-rate row count: %s", len(cleaned_rows))
    if not cleaned_rows:
        raise ValueError(
            f"All rows in {RAW_FILE} were filtered out during cleaning. "
            "Check city names, units, and numeric values."
        )

    output_columns = [
        "city",
        "water_rate_usd_per_kgal",
        "wastewater_rate_usd_per_kgal",
        "combined_rate_usd_per_kgal",
        "utility_cost_pressure_score",
        "source_url",
        "effective_date",
        "notes",
    ]
    write_csv(processed_path, cleaned_rows, output_columns)
    logging.info("Saved cleaned city rates to %s", processed_path)


if __name__ == "__main__":
    run()
