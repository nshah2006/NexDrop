"""Assemble and upsert final building-level enrichment features."""

from __future__ import annotations

import logging
import os
import re
from pathlib import Path
from typing import Any, Dict, List, Optional

import psycopg2
from dotenv import load_dotenv
from psycopg2.extras import execute_batch

from src.config import FINANCIAL_PROCESSED_DIR, REGULATORY_PROCESSED_DIR, CORPORATE_PROCESSED_DIR
from src.scoring.roi import annual_savings_usd, estimated_payback_years
from src.scoring.viability import compute_viability
from src.scoring.water_capture import annual_capture_gallons
from src.utils.io import read_csv
from src.utils.normalize import normalize_city_name, normalize_company_name, normalize_state_name, to_float

SQFT_PER_SQM = 10.76391041671
DEFAULT_RUNOFF_COEFFICIENT = 0.85
BASE_BUILDING_TABLE = "building_targets"
COMPANY_NAME_CANDIDATE_COLUMNS = (
    "corporate_entity_name",
    "company_name",
    "owner_name",
    "tenant_name",
)

FINANCIAL_COLUMNS = [
    "city",
    "water_rate_usd_per_kgal",
    "wastewater_rate_usd_per_kgal",
    "utility_cost_pressure_score",
]
POLICY_COLUMNS = [
    "city",
    "state",
    "policy_support_score",
    "tax_incentive_score",
]
CORPORATE_COLUMNS = [
    "corporate_entity_name",
    "normalized_company_name",
    "esg_signal_score",
    "climate_risk_disclosure_score",
]


def _safe_float(value: Any) -> Optional[float]:
    """Convert to float while preserving nulls."""
    if value is None:
        return None
    return to_float(value, None)


def _load_processed_rows(path: Path, required_columns: List[str], label: str) -> List[Dict[str, str]]:
    """
    Load processed CSV rows safely.

    Missing or header-only processed files return empty rows with clear warnings so
    base-building assembly can continue with partial enrichment coverage.
    """
    if not path.exists():
        logging.warning(
            "%s file missing: %s. Proceeding with null %s joins.",
            label,
            path,
            label.lower(),
        )
        return []

    rows = read_csv(path)
    if not rows:
        logging.warning(
            "%s file has headers only/no rows: %s. Proceeding with null %s joins.",
            label,
            path,
            label.lower(),
        )
        return []

    missing_columns = [column for column in required_columns if column not in rows[0]]
    if missing_columns:
        raise ValueError(
            f"{label} file {path} is missing required columns: {', '.join(missing_columns)}."
        )
    return rows


def _safe_table_name(value: str) -> str:
    """Allow only simple unquoted SQL identifiers for table names."""
    if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", value):
        raise ValueError(f"Unsafe table name: {value}")
    return value


def _load_financial_by_city() -> Dict[str, Dict[str, Any]]:
    """Load cleaned financial rates and index by canonical city."""
    path = FINANCIAL_PROCESSED_DIR / "city_rates_clean.csv"
    rows = _load_processed_rows(path, FINANCIAL_COLUMNS, "Financial processed")
    index: Dict[str, Dict[str, Any]] = {}
    for row in rows:
        city = normalize_city_name(row.get("city"))
        if city is None:
            continue
        index[city] = {
            "water_rate_usd_per_kgal": _safe_float(row.get("water_rate_usd_per_kgal")),
            "wastewater_rate_usd_per_kgal": _safe_float(row.get("wastewater_rate_usd_per_kgal")),
            "utility_cost_pressure_score": _safe_float(row.get("utility_cost_pressure_score")),
        }
    return index


def _load_policy_by_city_state() -> Dict[tuple[str, str], Dict[str, Any]]:
    """
    Load cleaned policy signals and index by (city, state).

    If multiple rows exist per city/state, keep the highest support/incentive score.
    """
    path = REGULATORY_PROCESSED_DIR / "policy_signals_clean.csv"
    rows = _load_processed_rows(path, POLICY_COLUMNS, "Policy processed")
    index: Dict[tuple[str, str], Dict[str, Any]] = {}
    for row in rows:
        city = normalize_city_name(row.get("city"))
        state = normalize_state_name(row.get("state"))
        if city is None or state is None:
            continue

        key = (city, state)
        current = index.get(key)
        candidate = {
            "policy_support_score": _safe_float(row.get("policy_support_score")),
            "tax_incentive_score": _safe_float(row.get("tax_incentive_score")),
        }

        if current is None:
            index[key] = candidate
            continue

        # Deterministic aggregation: keep max available score values.
        current["policy_support_score"] = max(
            value
            for value in (
                current.get("policy_support_score"),
                candidate.get("policy_support_score"),
            )
            if value is not None
        ) if (current.get("policy_support_score") is not None or candidate.get("policy_support_score") is not None) else None
        current["tax_incentive_score"] = max(
            value
            for value in (
                current.get("tax_incentive_score"),
                candidate.get("tax_incentive_score"),
            )
            if value is not None
        ) if (current.get("tax_incentive_score") is not None or candidate.get("tax_incentive_score") is not None) else None
        index[key] = current
    return index


def _load_corporate_by_normalized_name() -> Dict[str, Dict[str, Any]]:
    """Load cleaned corporate signals indexed by normalized company name."""
    path = CORPORATE_PROCESSED_DIR / "corporate_signals_clean.csv"
    rows = _load_processed_rows(path, CORPORATE_COLUMNS, "Corporate processed")
    index: Dict[str, Dict[str, Any]] = {}
    for row in rows:
        normalized = normalize_company_name(row.get("normalized_company_name") or row.get("corporate_entity_name"))
        if not normalized:
            continue
        index[normalized] = {
            "corporate_entity_name": (row.get("corporate_entity_name") or "").strip() or None,
            "esg_signal_score": _safe_float(row.get("esg_signal_score")),
            "climate_risk_disclosure_score": _safe_float(row.get("climate_risk_disclosure_score")),
        }
    return index


def _detect_existing_columns(
    cursor: psycopg2.extensions.cursor, table_name: str, candidate_columns: tuple[str, ...]
) -> List[str]:
    """Return candidate columns that actually exist on the base building table."""
    cursor.execute(
        """
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = %s
        """,
        (table_name,),
    )
    existing = {row[0] for row in cursor.fetchall()}
    return [column for column in candidate_columns if column in existing]


def _fetch_base_buildings(
    cursor: psycopg2.extensions.cursor, table_name: str
) -> List[Dict[str, Any]]:
    """Fetch base building rows from existing geospatial table."""
    company_columns = _detect_existing_columns(cursor, table_name, COMPANY_NAME_CANDIDATE_COLUMNS)

    select_fields = [
        "id",
        "city",
        "source_region",
        "roof_area_sqft",
        "area_in_meters",
        "annual_rainfall_inches",
        "flood_risk_score",
    ]
    select_fields.extend(company_columns)

    available_columns = _detect_existing_columns(cursor, table_name, tuple(select_fields))
    required_columns = ["id", "city", "source_region", "roof_area_sqft"]
    for column in required_columns:
        if column not in available_columns:
            raise RuntimeError(
                f"Base building table '{table_name}' is missing required column '{column}'."
            )

    query = f"SELECT {', '.join(available_columns)} FROM {table_name};"
    cursor.execute(query)
    rows = cursor.fetchall()
    colnames = [desc[0] for desc in cursor.description]
    return [dict(zip(colnames, row)) for row in rows]


def _choose_corporate_name(base_row: Dict[str, Any]) -> Optional[str]:
    """Choose first available corporate/entity string from known base columns."""
    for column in COMPANY_NAME_CANDIDATE_COLUMNS:
        value = base_row.get(column)
        if value is not None and str(value).strip():
            return str(value).strip()
    return None


def _resolve_roof_area_sqft(base_row: Dict[str, Any]) -> Optional[float]:
    """Resolve roof area in sqft using existing field or sqm fallback."""
    roof_area_sqft = _safe_float(base_row.get("roof_area_sqft"))
    if roof_area_sqft is not None:
        return roof_area_sqft
    area_in_meters = _safe_float(base_row.get("area_in_meters"))
    if area_in_meters is None:
        return None
    return round(area_in_meters * SQFT_PER_SQM, 6)


def _assemble_rows(
    base_rows: List[Dict[str, Any]],
    financial_by_city: Dict[str, Dict[str, Any]],
    policy_by_city_state: Dict[tuple[str, str], Dict[str, Any]],
    corporate_by_name: Dict[str, Dict[str, Any]],
) -> tuple[List[Dict[str, Any]], Dict[str, int]]:
    """Assemble final feature rows and return coverage counters."""
    assembled: List[Dict[str, Any]] = []
    coverage = {
        "financial_city_matches": 0,
        "policy_city_state_matches": 0,
        "corporate_name_matches": 0,
        "fully_scored_rows": 0,
        "partially_scored_rows": 0,
    }

    for base in base_rows:
        building_id = base.get("id")
        city = normalize_city_name(base.get("city")) or (str(base.get("city")).strip() if base.get("city") else None)
        source_region = normalize_state_name(base.get("source_region")) or (
            str(base.get("source_region")).strip() if base.get("source_region") else None
        )

        financial = financial_by_city.get(city or "")
        if financial is not None:
            coverage["financial_city_matches"] += 1

        policy = None
        if city and source_region:
            policy = policy_by_city_state.get((city, source_region))
        if policy is not None:
            coverage["policy_city_state_matches"] += 1

        raw_corporate_name = _choose_corporate_name(base)
        normalized_corporate_name = normalize_company_name(raw_corporate_name) if raw_corporate_name else ""
        corporate = corporate_by_name.get(normalized_corporate_name) if normalized_corporate_name else None
        if corporate is not None:
            coverage["corporate_name_matches"] += 1

        roof_area_sqft = _resolve_roof_area_sqft(base)
        annual_rainfall_inches = _safe_float(base.get("annual_rainfall_inches"))
        flood_risk_score = _safe_float(base.get("flood_risk_score"))
        utility_cost_pressure_score = (
            financial.get("utility_cost_pressure_score") if financial else None
        )
        policy_support_score = policy.get("policy_support_score") if policy else None
        tax_incentive_score = policy.get("tax_incentive_score") if policy else None
        esg_signal_score = corporate.get("esg_signal_score") if corporate else None
        climate_risk_disclosure_score = (
            corporate.get("climate_risk_disclosure_score") if corporate else None
        )

        estimated_capture = None
        estimated_savings = None
        estimated_payback = None
        viability_score = None
        viability_tier = None

        # Assumptions are explicit and deterministic:
        # - If rainfall is missing, keep all computed outputs null.
        # - Reuse demand defaults to 70% of estimated annual capture.
        # - System cost heuristic: max(50000, roof_area_sqft * 1.5).
        if roof_area_sqft is not None and annual_rainfall_inches is not None:
            estimated_capture = annual_capture_gallons(
                roof_area_sqft=roof_area_sqft,
                annual_rainfall_inches=annual_rainfall_inches,
                runoff_coefficient=DEFAULT_RUNOFF_COEFFICIENT,
            )
            annual_reuse_demand_gallons = estimated_capture * 0.7
            if (
                financial is not None
                and financial.get("water_rate_usd_per_kgal") is not None
                and financial.get("wastewater_rate_usd_per_kgal") is not None
            ):
                estimated_savings = annual_savings_usd(
                    annual_capture_gallons=estimated_capture,
                    annual_reuse_demand_gallons=annual_reuse_demand_gallons,
                    water_rate_usd_per_kgal=financial["water_rate_usd_per_kgal"],
                    wastewater_rate_usd_per_kgal=financial["wastewater_rate_usd_per_kgal"],
                )
                system_cost_usd = max(50000.0, roof_area_sqft * 1.5)
                estimated_payback = estimated_payback_years(
                    system_cost_usd=system_cost_usd,
                    annual_savings_usd=estimated_savings,
                )

            # Viability requires all weighted inputs present; otherwise stay null.
            if all(
                value is not None
                for value in (
                    utility_cost_pressure_score,
                    flood_risk_score,
                    policy_support_score,
                    tax_incentive_score,
                    esg_signal_score,
                )
            ):
                viability_result = compute_viability(
                    roof_area_sqft=roof_area_sqft,
                    annual_rainfall_inches=annual_rainfall_inches,
                    utility_cost_pressure_score=utility_cost_pressure_score,
                    flood_risk_score=flood_risk_score,
                    policy_support_score=policy_support_score,
                    tax_incentive_score=tax_incentive_score,
                    esg_signal_score=esg_signal_score,
                )
                viability_score = viability_result["viability_score"]
                viability_tier = viability_result["viability_tier"]

        if estimated_capture is not None and estimated_savings is not None and viability_score is not None:
            coverage["fully_scored_rows"] += 1
        else:
            coverage["partially_scored_rows"] += 1

        assembled.append(
            {
                "building_id": building_id,
                "city": city,
                "source_region": source_region,
                "corporate_entity_name": (
                    corporate.get("corporate_entity_name")
                    if corporate is not None
                    else raw_corporate_name
                ),
                "roof_area_sqft": roof_area_sqft,
                "annual_rainfall_inches": annual_rainfall_inches,
                "water_rate_usd_per_kgal": financial.get("water_rate_usd_per_kgal") if financial else None,
                "wastewater_rate_usd_per_kgal": financial.get("wastewater_rate_usd_per_kgal") if financial else None,
                "utility_cost_pressure_score": utility_cost_pressure_score,
                "flood_risk_score": flood_risk_score,
                "policy_support_score": policy_support_score,
                "tax_incentive_score": tax_incentive_score,
                "esg_signal_score": esg_signal_score,
                "climate_risk_disclosure_score": climate_risk_disclosure_score,
                "estimated_capture_gal_per_year": estimated_capture,
                "estimated_annual_savings_usd": estimated_savings,
                "estimated_payback_years": estimated_payback,
                "viability_score": viability_score,
                "viability_tier": viability_tier,
            }
        )
    return assembled, coverage


UPSERT_SQL = """
-- NOTE: investment_analysis is the canonical field for AI-generated summaries.
-- This deterministic assembly pipeline leaves it nullable/preserved for downstream AI writes.
INSERT INTO final_building_features (
  building_id,
  city,
  source_region,
  corporate_entity_name,
  roof_area_sqft,
  annual_rainfall_inches,
  water_rate_usd_per_kgal,
  wastewater_rate_usd_per_kgal,
  utility_cost_pressure_score,
  flood_risk_score,
  policy_support_score,
  tax_incentive_score,
  esg_signal_score,
  climate_risk_disclosure_score,
  estimated_capture_gal_per_year,
  estimated_annual_savings_usd,
  estimated_payback_years,
  viability_score,
  viability_tier
) VALUES (
  %(building_id)s,
  %(city)s,
  %(source_region)s,
  %(corporate_entity_name)s,
  %(roof_area_sqft)s,
  %(annual_rainfall_inches)s,
  %(water_rate_usd_per_kgal)s,
  %(wastewater_rate_usd_per_kgal)s,
  %(utility_cost_pressure_score)s,
  %(flood_risk_score)s,
  %(policy_support_score)s,
  %(tax_incentive_score)s,
  %(esg_signal_score)s,
  %(climate_risk_disclosure_score)s,
  %(estimated_capture_gal_per_year)s,
  %(estimated_annual_savings_usd)s,
  %(estimated_payback_years)s,
  %(viability_score)s,
  %(viability_tier)s
)
ON CONFLICT (building_id) DO UPDATE SET
  city = EXCLUDED.city,
  source_region = EXCLUDED.source_region,
  corporate_entity_name = EXCLUDED.corporate_entity_name,
  roof_area_sqft = EXCLUDED.roof_area_sqft,
  annual_rainfall_inches = EXCLUDED.annual_rainfall_inches,
  water_rate_usd_per_kgal = EXCLUDED.water_rate_usd_per_kgal,
  wastewater_rate_usd_per_kgal = EXCLUDED.wastewater_rate_usd_per_kgal,
  utility_cost_pressure_score = EXCLUDED.utility_cost_pressure_score,
  flood_risk_score = EXCLUDED.flood_risk_score,
  policy_support_score = EXCLUDED.policy_support_score,
  tax_incentive_score = EXCLUDED.tax_incentive_score,
  esg_signal_score = EXCLUDED.esg_signal_score,
  climate_risk_disclosure_score = EXCLUDED.climate_risk_disclosure_score,
  estimated_capture_gal_per_year = EXCLUDED.estimated_capture_gal_per_year,
  estimated_annual_savings_usd = EXCLUDED.estimated_annual_savings_usd,
  estimated_payback_years = EXCLUDED.estimated_payback_years,
  viability_score = EXCLUDED.viability_score,
  viability_tier = EXCLUDED.viability_tier;
"""


def run() -> None:
    """Build final building features and upsert into Postgres."""
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    load_dotenv()

    db_url = os.getenv("SUPABASE_DB_URL")
    if not db_url:
        raise RuntimeError("SUPABASE_DB_URL is missing in .env")
    base_table = _safe_table_name(
        os.getenv("RAINTWIN_BASE_BUILDING_TABLE", BASE_BUILDING_TABLE)
    )

    financial_by_city = _load_financial_by_city()
    policy_by_city_state = _load_policy_by_city_state()
    corporate_by_name = _load_corporate_by_normalized_name()
    logging.info(
        "Loaded processed signals: financial_cities=%s policy_city_state=%s corporate_entities=%s",
        len(financial_by_city),
        len(policy_by_city_state),
        len(corporate_by_name),
    )

    with psycopg2.connect(db_url) as connection:
        with connection.cursor() as cursor:
            base_rows = _fetch_base_buildings(cursor, base_table)
            logging.info("Fetched base building rows: %s (table=%s)", len(base_rows), base_table)

            assembled_rows, coverage = _assemble_rows(
                base_rows, financial_by_city, policy_by_city_state, corporate_by_name
            )
            logging.info(
                "Join coverage: financial=%s/%s policy=%s/%s corporate=%s/%s",
                coverage["financial_city_matches"],
                len(base_rows),
                coverage["policy_city_state_matches"],
                len(base_rows),
                coverage["corporate_name_matches"],
                len(base_rows),
            )
            logging.info(
                "Scoring coverage: fully_scored=%s partially_scored=%s",
                coverage["fully_scored_rows"],
                coverage["partially_scored_rows"],
            )

            execute_batch(cursor, UPSERT_SQL, assembled_rows, page_size=500)
            connection.commit()
            logging.info("Upserted final_building_features rows: %s", len(assembled_rows))


if __name__ == "__main__":
    run()
