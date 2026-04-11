"""Deterministic viability scoring for RainTwin feature simulation."""

from __future__ import annotations

from typing import Dict


WEIGHTS = {
    "roof_area": 0.25,
    "rainfall": 0.15,
    "utility_cost_pressure": 0.20,
    "flood_risk": 0.10,
    "policy_support": 0.10,
    "tax_incentive": 0.10,
    "esg_signal": 0.10,
}


def clip_0_1(value: float) -> float:
    """Clip a numeric value into [0, 1]."""
    return max(0.0, min(1.0, float(value)))


def min_max_normalize(value: float, min_value: float, max_value: float, default: float = 0.0) -> float:
    """Normalize value into [0, 1] with deterministic bounds."""
    if value is None:
        return clip_0_1(default)
    if max_value <= min_value:
        return clip_0_1(default)
    normalized = (float(value) - min_value) / (max_value - min_value)
    return clip_0_1(normalized)


def viability_tier(viability_score: float) -> str:
    """Map viability score to ordinal tier labels."""
    score = clip_0_1(viability_score)
    if score < 0.34:
        return "Low"
    if score < 0.67:
        return "Medium"
    return "High"


def compute_viability(
    roof_area_sqft: float,
    annual_rainfall_inches: float,
    utility_cost_pressure_score: float,
    flood_risk_score: float,
    policy_support_score: float,
    tax_incentive_score: float,
    esg_signal_score: float,
) -> Dict[str, float | str]:
    """
    Compute weighted viability score in [0, 1] and tier label.

    Normalization assumptions for continuous inputs:
    - roof_area_sqft: 0 to 200,000 sqft
    - annual_rainfall_inches: 0 to 60 inches
    Other signals are expected in [0, 1] and are clipped for safety.
    """
    roof_area_norm = min_max_normalize(roof_area_sqft, 0.0, 200000.0)
    rainfall_norm = min_max_normalize(annual_rainfall_inches, 0.0, 60.0)

    utility_norm = clip_0_1(utility_cost_pressure_score or 0.0)
    flood_norm = clip_0_1(flood_risk_score or 0.0)
    policy_norm = clip_0_1(policy_support_score or 0.0)
    tax_norm = clip_0_1(tax_incentive_score or 0.0)
    esg_norm = clip_0_1(esg_signal_score or 0.0)

    score = (
        (roof_area_norm * WEIGHTS["roof_area"])
        + (rainfall_norm * WEIGHTS["rainfall"])
        + (utility_norm * WEIGHTS["utility_cost_pressure"])
        + (flood_norm * WEIGHTS["flood_risk"])
        + (policy_norm * WEIGHTS["policy_support"])
        + (tax_norm * WEIGHTS["tax_incentive"])
        + (esg_norm * WEIGHTS["esg_signal"])
    )
    score = round(clip_0_1(score), 6)

    return {
        "viability_score": score,
        "viability_tier": viability_tier(score),
    }
