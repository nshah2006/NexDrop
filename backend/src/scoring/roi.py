"""Deterministic ROI helpers for RainTwin simulation APIs."""

from __future__ import annotations

from typing import Optional


def annual_savings_usd(
    annual_capture_gallons: float,
    annual_reuse_demand_gallons: float,
    water_rate_usd_per_kgal: float,
    wastewater_rate_usd_per_kgal: float,
) -> float:
    """
    Estimate annual utility savings from captured/reused rainwater.

    Savings are capped by demand to avoid over-claiming value from unusable water.
    """
    capture = max(0.0, float(annual_capture_gallons or 0.0))
    demand = max(0.0, float(annual_reuse_demand_gallons or 0.0))
    water_rate = max(0.0, float(water_rate_usd_per_kgal or 0.0))
    wastewater_rate = max(0.0, float(wastewater_rate_usd_per_kgal or 0.0))

    utilized_gallons = min(capture, demand)
    total_rate_per_kgal = water_rate + wastewater_rate
    savings = (utilized_gallons / 1000.0) * total_rate_per_kgal
    return round(savings, 6)


def estimated_payback_years(system_cost_usd: float, annual_savings_usd: float) -> Optional[float]:
    """
    Estimate simple payback period in years.

    Returns None when annual savings are zero/negative.
    """
    system_cost = max(0.0, float(system_cost_usd or 0.0))
    savings = float(annual_savings_usd or 0.0)
    if savings <= 0:
        return None
    return round(system_cost / savings, 6)
