"""Batch-generate and persist investment analyses for final building features."""

from __future__ import annotations

import logging
import os
from typing import Any, Dict, List

from dotenv import load_dotenv

from src.api.db import get_db_cursor
from src.services.ollama_client import (
    check_ollama_connectivity,
    generate_investment_analysis,
)

FEATURE_COLUMNS = (
    "building_id",
    "viability_score",
    "viability_tier",
    "estimated_annual_savings_usd",
    "estimated_payback_years",
    "roof_area_sqft",
    "annual_rainfall_inches",
    "utility_cost_pressure_score",
    "policy_support_score",
    "tax_incentive_score",
    "esg_signal_score",
    "investment_analysis",
)


def _fetch_target_rows(limit: int) -> List[Dict[str, Any]]:
    """Fetch rows that need investment analysis generation."""
    where_clause = (
        "investment_analysis IS NULL OR btrim(investment_analysis) = ''"
    )
    with get_db_cursor() as cursor:
        cursor.execute(
            f"""
            SELECT {", ".join(FEATURE_COLUMNS)}
            FROM final_building_features
            WHERE {where_clause}
            ORDER BY building_id
            LIMIT %s
            """,
            (limit,),
        )
        return [dict(row) for row in cursor.fetchall()]


def _update_investment_analysis(building_id: int, investment_analysis: str) -> None:
    """Persist generated analysis text for one building."""
    with get_db_cursor() as cursor:
        cursor.execute(
            """
            UPDATE final_building_features
            SET investment_analysis = %s
            WHERE building_id = %s
            """,
            (investment_analysis, building_id),
        )
        cursor.connection.commit()


def run() -> None:
    """Generate analyses for rows missing investment_analysis."""
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    load_dotenv()

    healthy, status_message = check_ollama_connectivity()
    if not healthy:
        raise RuntimeError(status_message)
    logging.info(status_message)

    batch_limit = int(os.getenv("INVESTMENT_ANALYSIS_BATCH_LIMIT", "500"))
    target_rows = _fetch_target_rows(limit=batch_limit)
    logging.info("Rows queued for investment analysis generation: %s", len(target_rows))

    updated = 0
    skipped = 0
    for row in target_rows:
        building_id = row.get("building_id")
        if building_id is None:
            skipped += 1
            continue

        generated = generate_investment_analysis(row)
        if not generated:
            skipped += 1
            logging.warning("Skipping building_id=%s due to generation failure.", building_id)
            continue

        _update_investment_analysis(building_id=building_id, investment_analysis=generated)
        updated += 1

    logging.info(
        "Investment analysis batch completed. updated=%s skipped=%s requested=%s",
        updated,
        skipped,
        len(target_rows),
    )


if __name__ == "__main__":
    run()
