"""Clean and merge SEC/SBTi/LEED corporate enrichment signals."""

from __future__ import annotations

import csv
import logging
from typing import Dict, List, Tuple

from src.config import CORPORATE_PROCESSED_DIR, CORPORATE_RAW_DIR, ensure_data_directories
from src.utils.io import write_csv
from src.utils.normalize import normalize_company_name, to_bool, to_float

SEC_RAW_FILE = "data/raw/corporate/sec_entities_raw.csv"
SBTI_RAW_FILE = "data/raw/corporate/sbti_companies_raw.csv"
LEED_RAW_FILE = "data/raw/corporate/leed_projects_raw.csv"

SEC_SOURCE_GUIDANCE = (
    "Populate from SEC filings/disclosure references that include climate-risk disclosure context."
)
SBTI_SOURCE_GUIDANCE = "Populate from SBTi company listing snapshots."
LEED_SOURCE_GUIDANCE = "Populate from USGBC/LEED project or owner listings."

SEC_REQUIRED_COLUMNS = [
    "corporate_entity_name",
    "climate_risk_disclosure_score",
    "sec_source_url",
    "notes",
]
SBTI_REQUIRED_COLUMNS = [
    "corporate_entity_name",
    "sbti_flag",
    "sbti_source_url",
    "notes",
]
LEED_REQUIRED_COLUMNS = [
    "corporate_entity_name",
    "leed_flag",
    "leed_source_url",
    "notes",
]


def normalize_score_0_1(value: object, default: float = 0.0) -> float:
    """Normalize numeric score into 0-1 range (accepts 0-1 or 0-100 inputs)."""
    number = to_float(value, default)
    if number is None:
        return default
    if number > 1.0 and number <= 100.0:
        number = number / 100.0
    number = max(0.0, min(1.0, number))
    return round(number, 6)


def compute_esg_signal_score(sbti_flag: bool, leed_flag: bool) -> float:
    """
    Compute deterministic ESG signal score on 0-1 scale.

    Weighting:
    - SBTi flag: 0.6
    - LEED flag: 0.4
    """
    score = 0.0
    if sbti_flag:
        score += 0.6
    if leed_flag:
        score += 0.4
    return round(score, 6)


def validate_required_columns(fieldnames: List[str], required: List[str], label: str) -> None:
    """Fail clearly if a raw CSV snapshot is missing required columns."""
    present = set(fieldnames)
    missing = [column for column in required if column not in present]
    if missing:
        source_guidance = {
            "SEC": SEC_SOURCE_GUIDANCE,
            "SBTi": SBTI_SOURCE_GUIDANCE,
            "LEED": LEED_SOURCE_GUIDANCE,
        }.get(label, "Populate from verified official source snapshots.")
        raise ValueError(
            f"Missing required columns in {label} raw file: {', '.join(missing)}. "
            f"Expected columns: {', '.join(required)}. "
            f"Source guidance: {source_guidance}"
        )


def load_csv(path, required_columns: List[str], label: str) -> List[Dict[str, str]]:
    """Load and validate one raw corporate signal CSV."""
    with path.open("r", encoding="utf-8", newline="") as file_handle:
        reader = csv.DictReader(file_handle)
        fieldnames = reader.fieldnames or []
        validate_required_columns(fieldnames, required_columns, label)
        rows = list(reader)
    if not rows:
        source_guidance = {
            "SEC": SEC_SOURCE_GUIDANCE,
            "SBTi": SBTI_SOURCE_GUIDANCE,
            "LEED": LEED_SOURCE_GUIDANCE,
        }.get(label, "Populate from verified official source snapshots.")
        raise ValueError(
            f"{path} has headers only and no data rows. "
            f"Expected columns: {', '.join(required_columns)}. "
            f"Source guidance: {source_guidance}"
        )
    logging.info("%s raw row count: %s", label, len(rows))
    return rows


def _append_note(existing: str, note: str) -> str:
    """Append a note segment while preventing duplicate text."""
    cleaned_note = (note or "").strip()
    if not cleaned_note:
        return existing
    if not existing:
        return cleaned_note
    parts = [part.strip() for part in existing.split(" | ")]
    if cleaned_note in parts:
        return existing
    return f"{existing} | {cleaned_note}"


def merge_corporate_signals(
    sec_rows: List[Dict[str, str]],
    sbti_rows: List[Dict[str, str]],
    leed_rows: List[Dict[str, str]],
) -> List[Dict[str, object]]:
    """Merge SEC, SBTi, and LEED snapshots into one clean corporate table."""
    merged: Dict[str, Dict[str, object]] = {}

    def get_or_create(raw_name: str) -> Tuple[str, Dict[str, object]] | Tuple[None, None]:
        normalized = normalize_company_name(raw_name)
        if not normalized:
            return None, None

        if normalized not in merged:
            merged[normalized] = {
                "corporate_entity_name": (raw_name or "").strip(),
                "normalized_company_name": normalized,
                "sbti_flag": False,
                "leed_flag": False,
                "esg_signal_score": 0.0,
                "climate_risk_disclosure_score": 0.0,
                "sec_source_url": "",
                "sbti_source_url": "",
                "leed_source_url": "",
                "notes": "",
            }
        return normalized, merged[normalized]

    for row_index, row in enumerate(sec_rows, start=1):
        normalized, target = get_or_create(row.get("corporate_entity_name", ""))
        if target is None:
            logging.warning("Skipping SEC row %s: missing corporate_entity_name", row_index)
            continue

        target["climate_risk_disclosure_score"] = normalize_score_0_1(
            row.get("climate_risk_disclosure_score"),
            default=float(target["climate_risk_disclosure_score"]),
        )
        if not target["sec_source_url"]:
            target["sec_source_url"] = (row.get("sec_source_url") or "").strip()
        target["notes"] = _append_note(str(target["notes"]), row.get("notes", ""))

    for row_index, row in enumerate(sbti_rows, start=1):
        normalized, target = get_or_create(row.get("corporate_entity_name", ""))
        if target is None:
            logging.warning("Skipping SBTi row %s: missing corporate_entity_name", row_index)
            continue

        target["sbti_flag"] = bool(target["sbti_flag"]) or to_bool(row.get("sbti_flag"), False)
        if not target["sbti_source_url"]:
            target["sbti_source_url"] = (row.get("sbti_source_url") or "").strip()
        target["notes"] = _append_note(str(target["notes"]), row.get("notes", ""))

    for row_index, row in enumerate(leed_rows, start=1):
        normalized, target = get_or_create(row.get("corporate_entity_name", ""))
        if target is None:
            logging.warning("Skipping LEED row %s: missing corporate_entity_name", row_index)
            continue

        target["leed_flag"] = bool(target["leed_flag"]) or to_bool(row.get("leed_flag"), False)
        if not target["leed_source_url"]:
            target["leed_source_url"] = (row.get("leed_source_url") or "").strip()
        target["notes"] = _append_note(str(target["notes"]), row.get("notes", ""))

    rows = []
    for normalized in sorted(merged.keys()):
        target = merged[normalized]
        target["esg_signal_score"] = compute_esg_signal_score(
            bool(target["sbti_flag"]), bool(target["leed_flag"])
        )
        rows.append(target)
    return rows


def run() -> None:
    """Load raw CSV snapshots, clean/merge them, and write processed output CSV."""
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    ensure_data_directories()

    sec_path = CORPORATE_RAW_DIR / "sec_entities_raw.csv"
    sbti_path = CORPORATE_RAW_DIR / "sbti_companies_raw.csv"
    leed_path = CORPORATE_RAW_DIR / "leed_projects_raw.csv"
    processed_path = CORPORATE_PROCESSED_DIR / "corporate_signals_clean.csv"

    sec_rows = load_csv(sec_path, SEC_REQUIRED_COLUMNS, "SEC")
    sbti_rows = load_csv(sbti_path, SBTI_REQUIRED_COLUMNS, "SBTi")
    leed_rows = load_csv(leed_path, LEED_REQUIRED_COLUMNS, "LEED")

    merged_rows = merge_corporate_signals(sec_rows, sbti_rows, leed_rows)
    logging.info("Merged corporate row count: %s", len(merged_rows))
    if not merged_rows:
        raise ValueError(
            "No corporate records remained after merging SEC/SBTi/LEED inputs. "
            "Check corporate_entity_name values and normalization compatibility."
        )

    output_columns = [
        "corporate_entity_name",
        "normalized_company_name",
        "sbti_flag",
        "leed_flag",
        "esg_signal_score",
        "climate_risk_disclosure_score",
        "sec_source_url",
        "sbti_source_url",
        "leed_source_url",
        "notes",
    ]
    write_csv(processed_path, merged_rows, output_columns)
    logging.info("Saved cleaned corporate signals to %s", processed_path)


if __name__ == "__main__":
    run()
