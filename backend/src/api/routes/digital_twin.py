"""Digital twin API routes for full feature overlays."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from src.api.db import fetch_final_building_row

router = APIRouter(prefix="/buildings", tags=["digital-twin"])


class DigitalTwinResponse(BaseModel):
    """Merged final_building_features payload for digital twin overlays."""

    building_id: int
    city: Optional[str]
    source_region: Optional[str]
    corporate_entity_name: Optional[str]
    roof_area_sqft: Optional[float]
    annual_rainfall_inches: Optional[float]
    water_rate_usd_per_kgal: Optional[float]
    wastewater_rate_usd_per_kgal: Optional[float]
    utility_cost_pressure_score: Optional[float]
    flood_risk_score: Optional[float]
    policy_support_score: Optional[float]
    tax_incentive_score: Optional[float]
    esg_signal_score: Optional[float]
    climate_risk_disclosure_score: Optional[float]
    estimated_capture_gal_per_year: Optional[float]
    estimated_annual_savings_usd: Optional[float]
    estimated_payback_years: Optional[float]
    viability_score: Optional[float]
    viability_tier: Optional[str]


@router.get("/{building_id}/digital-twin", response_model=DigitalTwinResponse)
def get_digital_twin_overlay(building_id: int) -> DigitalTwinResponse:
    """Return merged final feature row for digital twin views."""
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

    return DigitalTwinResponse(
        building_id=building_id,
        city=row.get("city"),
        source_region=row.get("source_region"),
        corporate_entity_name=row.get("corporate_entity_name"),
        roof_area_sqft=row.get("roof_area_sqft"),
        annual_rainfall_inches=row.get("annual_rainfall_inches"),
        water_rate_usd_per_kgal=row.get("water_rate_usd_per_kgal"),
        wastewater_rate_usd_per_kgal=row.get("wastewater_rate_usd_per_kgal"),
        utility_cost_pressure_score=row.get("utility_cost_pressure_score"),
        flood_risk_score=row.get("flood_risk_score"),
        policy_support_score=row.get("policy_support_score"),
        tax_incentive_score=row.get("tax_incentive_score"),
        esg_signal_score=row.get("esg_signal_score"),
        climate_risk_disclosure_score=row.get("climate_risk_disclosure_score"),
        estimated_capture_gal_per_year=row.get("estimated_capture_gal_per_year"),
        estimated_annual_savings_usd=row.get("estimated_annual_savings_usd"),
        estimated_payback_years=row.get("estimated_payback_years"),
        viability_score=row.get("viability_score"),
        viability_tier=row.get("viability_tier"),
    )
