"""Corporate API routes for enterprise-level building enrichment."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from src.api.db import fetch_final_building_row, get_db_cursor
from src.utils.normalize import normalize_company_name

router = APIRouter(prefix="/buildings", tags=["corporate"])


class CorporateResponse(BaseModel):
    """Corporate enrichment metrics returned for one building."""

    corporate_entity_name: Optional[str]
    sbti_flag: Optional[bool]
    leed_flag: Optional[bool]
    esg_signal_score: Optional[float]
    climate_risk_disclosure_score: Optional[float]


@router.get("/{building_id}/corporate", response_model=CorporateResponse)
def get_corporate_summary(building_id: int) -> CorporateResponse:
    """Return corporate enrichment summary for a specific building."""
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

    corporate_name = feature_row.get("corporate_entity_name")
    sbti_flag = None
    leed_flag = None

    normalized_name = normalize_company_name(corporate_name) if corporate_name else ""
    if normalized_name:
        with get_db_cursor() as cursor:
            cursor.execute(
                """
                SELECT sbti_flag, leed_flag
                FROM corporate_signals
                WHERE normalized_company_name = %s
                LIMIT 1
                """,
                (normalized_name,),
            )
            corporate_row = cursor.fetchone()
            if corporate_row:
                sbti_flag = corporate_row.get("sbti_flag")
                leed_flag = corporate_row.get("leed_flag")

    return CorporateResponse(
        corporate_entity_name=corporate_name,
        sbti_flag=sbti_flag,
        leed_flag=leed_flag,
        esg_signal_score=feature_row.get("esg_signal_score"),
        climate_risk_disclosure_score=feature_row.get("climate_risk_disclosure_score"),
    )
