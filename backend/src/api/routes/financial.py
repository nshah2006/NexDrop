"""Financial API routes for building-level utility metrics."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from src.api.db import fetch_final_building_row

router = APIRouter(prefix="/buildings", tags=["financial"])


class FinancialResponse(BaseModel):
    """Financial metrics returned for one building."""

    city: Optional[str]
    water_rate_usd_per_kgal: Optional[float]
    wastewater_rate_usd_per_kgal: Optional[float]
    utility_cost_pressure_score: Optional[float]


@router.get("/{building_id}/financial", response_model=FinancialResponse)
def get_financial_summary(building_id: int) -> FinancialResponse:
    """Return city-level financial signals for a specific building."""
    try:
        row = fetch_final_building_row(building_id)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Building {building_id} not found in final_building_features.",
        )

    return FinancialResponse(
        city=row.get("city"),
        water_rate_usd_per_kgal=row.get("water_rate_usd_per_kgal"),
        wastewater_rate_usd_per_kgal=row.get("wastewater_rate_usd_per_kgal"),
        utility_cost_pressure_score=row.get("utility_cost_pressure_score"),
    )
