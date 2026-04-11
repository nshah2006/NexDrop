"""Deterministic rainwater capture calculations for RainTwin."""

from __future__ import annotations


GALLONS_PER_SQFT_INCH = 0.623


def annual_capture_gallons(
    roof_area_sqft: float,
    annual_rainfall_inches: float,
    runoff_coefficient: float = 0.85,
) -> float:
    """
    Estimate annual rainwater capture in gallons.

    Assumptions:
    - Roof catchment is represented as a single effective area.
    - Runoff coefficient captures first-flush/evaporation/loss effects.
    - Output is deterministic and unadjusted by storage constraints.
    """
    roof_area = max(0.0, float(roof_area_sqft or 0.0))
    rainfall = max(0.0, float(annual_rainfall_inches or 0.0))
    runoff = max(0.0, float(runoff_coefficient or 0.0))
    return round(roof_area * rainfall * runoff * GALLONS_PER_SQFT_INCH, 6)
