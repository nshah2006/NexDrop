"""Unit tests for deterministic RainTwin scoring formulas."""

import unittest

from src.scoring.roi import annual_savings_usd, estimated_payback_years
from src.scoring.viability import compute_viability
from src.scoring.water_capture import annual_capture_gallons


class ScoringTests(unittest.TestCase):
    """Tests for deterministic simulation/scoring helpers."""

    def test_annual_capture_calculation(self) -> None:
        """Capture formula should match roof*rain*runoff*0.623."""
        result = annual_capture_gallons(
            roof_area_sqft=10000,
            annual_rainfall_inches=30,
            runoff_coefficient=0.85,
        )
        self.assertAlmostEqual(result, 158865.0, places=6)

    def test_annual_savings_calculation(self) -> None:
        """Savings should be based on min(capture, demand) and total utility rate."""
        result = annual_savings_usd(
            annual_capture_gallons=200000,
            annual_reuse_demand_gallons=150000,
            water_rate_usd_per_kgal=6.0,
            wastewater_rate_usd_per_kgal=4.0,
        )
        self.assertAlmostEqual(result, 1500.0, places=6)

    def test_payback_edge_cases(self) -> None:
        """Payback should return None for non-positive savings."""
        self.assertIsNone(estimated_payback_years(system_cost_usd=100000, annual_savings_usd=0))
        self.assertIsNone(estimated_payback_years(system_cost_usd=100000, annual_savings_usd=-20))
        self.assertAlmostEqual(
            estimated_payback_years(system_cost_usd=120000, annual_savings_usd=12000),
            10.0,
            places=6,
        )

    def test_viability_score_range(self) -> None:
        """Viability score should stay in [0, 1] and produce a valid tier."""
        result = compute_viability(
            roof_area_sqft=999999,
            annual_rainfall_inches=100,
            utility_cost_pressure_score=1.2,
            flood_risk_score=-0.5,
            policy_support_score=0.7,
            tax_incentive_score=0.4,
            esg_signal_score=0.9,
        )
        self.assertGreaterEqual(result["viability_score"], 0.0)
        self.assertLessEqual(result["viability_score"], 1.0)
        self.assertIn(result["viability_tier"], {"Low", "Medium", "High"})


if __name__ == "__main__":
    unittest.main()
