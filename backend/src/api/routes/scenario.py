"""Scenario API routes for deterministic what-if recomputation."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from src.api.db import fetch_final_building_row
from src.scoring.roi import annual_savings_usd, estimated_payback_years
from src.scoring.viability import compute_viability
from src.scoring.water_capture import annual_capture_gallons

DEFAULT_RUNOFF_COEFFICIENT = 0.85

router = APIRouter(prefix="/scenario", tags=["scenario"])


class ScenarioRunRequest(BaseModel):
    """Scenario input body with optional deterministic overrides."""

    building_id: int
    annual_rainfall_inches: Optional[float] = None
    runoff_coefficient: Optional[float] = None
    annual_reuse_demand_gallons: Optional[float] = None
    water_rate_usd_per_kgal: Optional[float] = None
    wastewater_rate_usd_per_kgal: Optional[float] = None
    system_cost_usd: Optional[float] = None


class ScenarioRunResponse(BaseModel):
    """Scenario output payload with recomputed deterministic metrics."""

    estimated_capture_gal_per_year: Optional[float]
    estimated_annual_savings_usd: Optional[float]
    estimated_payback_years: Optional[float]
    viability_score: Optional[float]
    viability_tier: Optional[str]


@router.post("/run", response_model=ScenarioRunResponse)
def run_scenario(payload: ScenarioRunRequest) -> ScenarioRunResponse:
    """Recompute deterministic metrics using optional scenario overrides."""
    try:
        row = fetch_final_building_row(payload.building_id)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Building {payload.building_id} not found in final_building_features.",
        )

    roof_area_sqft = row.get("roof_area_sqft")
    annual_rainfall_inches = (
        payload.annual_rainfall_inches
        if payload.annual_rainfall_inches is not None
        else row.get("annual_rainfall_inches")
    )
    runoff_coefficient = (
        payload.runoff_coefficient
        if payload.runoff_coefficient is not None
        else DEFAULT_RUNOFF_COEFFICIENT
    )

    water_rate = (
        payload.water_rate_usd_per_kgal
        if payload.water_rate_usd_per_kgal is not None
        else (row.get("water_rate_usd_per_kgal") or 0.0)
    )
    wastewater_rate = (
        payload.wastewater_rate_usd_per_kgal
        if payload.wastewater_rate_usd_per_kgal is not None
        else (row.get("wastewater_rate_usd_per_kgal") or 0.0)
    )

    estimated_capture = None
    estimated_savings = None
    estimated_payback = None
    viability_score = None
    viability_tier = None

    # Keep null-handling explicit: missing rainfall means no capture/savings/payback/viability.
    if roof_area_sqft is not None and annual_rainfall_inches is not None:
        estimated_capture = annual_capture_gallons(
            roof_area_sqft=roof_area_sqft,
            annual_rainfall_inches=annual_rainfall_inches,
            runoff_coefficient=runoff_coefficient,
        )
        annual_reuse_demand = (
            payload.annual_reuse_demand_gallons
            if payload.annual_reuse_demand_gallons is not None
            else estimated_capture * 0.7
        )
        estimated_savings = annual_savings_usd(
            annual_capture_gallons=estimated_capture,
            annual_reuse_demand_gallons=annual_reuse_demand,
            water_rate_usd_per_kgal=water_rate,
            wastewater_rate_usd_per_kgal=wastewater_rate,
        )
        system_cost = (
            payload.system_cost_usd
            if payload.system_cost_usd is not None
            else max(50000.0, float(roof_area_sqft) * 1.5)
        )
        estimated_payback = estimated_payback_years(
            system_cost_usd=system_cost,
            annual_savings_usd=estimated_savings,
        )

        viability = compute_viability(
            roof_area_sqft=float(roof_area_sqft),
            annual_rainfall_inches=float(annual_rainfall_inches),
            utility_cost_pressure_score=float(row.get("utility_cost_pressure_score") or 0.0),
            flood_risk_score=float(row.get("flood_risk_score") or 0.0),
            policy_support_score=float(row.get("policy_support_score") or 0.0),
            tax_incentive_score=float(row.get("tax_incentive_score") or 0.0),
            esg_signal_score=float(row.get("esg_signal_score") or 0.0),
        )
        viability_score = float(viability["viability_score"])
        viability_tier = str(viability["viability_tier"])

    return ScenarioRunResponse(
        estimated_capture_gal_per_year=estimated_capture,
        estimated_annual_savings_usd=estimated_savings,
        estimated_payback_years=estimated_payback,
        viability_score=viability_score,
        viability_tier=viability_tier,
    )
