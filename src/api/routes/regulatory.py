"""Regulatory API routes for building-level policy metrics."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from src.api.db import fetch_final_building_row, get_db_cursor

router = APIRouter(prefix="/buildings", tags=["regulatory"])


class RegulatoryResponse(BaseModel):
    """Regulatory and policy signals returned for one building."""

    city: Optional[str]
    tax_incentive_flag: Optional[bool]
    tax_incentive_score: Optional[float]
    policy_support_score: Optional[float]
    policy_notes: Optional[str]


@router.get("/{building_id}/regulatory", response_model=RegulatoryResponse)
def get_regulatory_summary(building_id: int) -> RegulatoryResponse:
    """Return regulatory/policy context for a specific building."""
    try:
        feature_row = fetch_final_building_row(building_id)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc

    if feature_row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Building {building_id} not found in final_building_features.",
        )

    city = feature_row.get("city")
    state = feature_row.get("source_region")
    policy_notes = None
    tax_incentive_flag = None

    if city and state:
        with get_db_cursor() as cursor:
            cursor.execute(
                """
                SELECT tax_incentive_flag, policy_notes
                FROM policy_signals
                WHERE city = %s
                  AND state = %s
                ORDER BY created_at DESC, id DESC
                LIMIT 1
                """,
                (city, state),
            )
            policy_row = cursor.fetchone()
            if policy_row:
                policy_notes = policy_row.get("policy_notes")
                tax_incentive_flag = policy_row.get("tax_incentive_flag")

    return RegulatoryResponse(
        city=city,
        tax_incentive_flag=tax_incentive_flag,
        tax_incentive_score=feature_row.get("tax_incentive_score"),
        policy_support_score=feature_row.get("policy_support_score"),
        policy_notes=policy_notes,
    )
