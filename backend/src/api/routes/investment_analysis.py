"""Investment analysis API routes for read + regenerate workflows."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from src.api.db import fetch_final_building_row, get_db_cursor
from src.services.ollama_client import (
    check_ollama_connectivity,
    generate_investment_analysis,
)

router = APIRouter(prefix="/buildings", tags=["investment-analysis"])


class InvestmentAnalysisResponse(BaseModel):
    """Investment analysis payload for one building."""

    building_id: int
    investment_analysis: Optional[str]
    viability_score: Optional[float]
    viability_tier: Optional[str]
    estimated_annual_savings_usd: Optional[float]
    estimated_payback_years: Optional[float]


def _response_from_row(building_id: int, row: dict) -> InvestmentAnalysisResponse:
    """Shape DB row into API response payload."""
    return InvestmentAnalysisResponse(
        building_id=building_id,
        investment_analysis=row.get("investment_analysis"),
        viability_score=row.get("viability_score"),
        viability_tier=row.get("viability_tier"),
        estimated_annual_savings_usd=row.get("estimated_annual_savings_usd"),
        estimated_payback_years=row.get("estimated_payback_years"),
    )


@router.get("/{building_id}/investment-analysis", response_model=InvestmentAnalysisResponse)
def get_investment_analysis(building_id: int) -> InvestmentAnalysisResponse:
    """Return stored investment analysis and key ROI/viability fields."""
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

    return _response_from_row(building_id, row)


@router.post(
    "/{building_id}/investment-analysis/generate",
    response_model=InvestmentAnalysisResponse,
)
def generate_and_store_investment_analysis(building_id: int) -> InvestmentAnalysisResponse:
    """
    Regenerate investment analysis for one building, persist it, and return payload.
    """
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

    healthy, health_message = check_ollama_connectivity()
    if not healthy:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=health_message,
        )

    generated_analysis = generate_investment_analysis(row)
    if not generated_analysis:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=(
                "Failed to generate investment analysis from Ollama. "
                "Check Ollama availability, model config, and prompt inputs."
            ),
        )

    try:
        with get_db_cursor() as cursor:
            cursor.execute(
                """
                UPDATE final_building_features
                SET investment_analysis = %s
                WHERE building_id = %s
                RETURNING
                  building_id,
                  investment_analysis,
                  viability_score,
                  viability_tier,
                  estimated_annual_savings_usd,
                  estimated_payback_years
                """,
                (generated_analysis, building_id),
            )
            updated_row = cursor.fetchone()
            cursor.connection.commit()
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=(
                "Failed to store investment analysis. "
                "Ensure final_building_features has investment_analysis column."
            ),
        ) from exc

    if updated_row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Building {building_id} not found in final_building_features.",
        )

    return _response_from_row(building_id, dict(updated_row))
