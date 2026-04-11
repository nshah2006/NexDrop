"""Unit tests for city-rate conversion and utility pressure scoring."""

import unittest

from src.clean.clean_city_rates import (
    add_utility_cost_pressure_scores,
    convert_rate_to_usd_per_kgal,
)


class CityRateCleaningTests(unittest.TestCase):
    """Tests for deterministic financial city-rate cleaning behavior."""

    def test_convert_rate_to_usd_per_kgal_from_gal(self) -> None:
        """USD per gallon should scale by 1000."""
        converted = convert_rate_to_usd_per_kgal(0.015, "usd_per_gal")
        self.assertEqual(converted, 15.0)

    def test_convert_rate_to_usd_per_kgal_from_ccf(self) -> None:
        """USD per CCF should convert using 0.748052 kgal per CCF."""
        converted = convert_rate_to_usd_per_kgal(10.0, "usd_per_ccf")
        self.assertAlmostEqual(converted, 13.368055, places=6)

    def test_utility_cost_pressure_score_min_max_scaling(self) -> None:
        """Combined rates should map to 0, 0.5, and 1.0 under min-max scaling."""
        rows = [
            {"city": "Austin", "combined_rate_usd_per_kgal": 10.0},
            {"city": "Dallas", "combined_rate_usd_per_kgal": 20.0},
            {"city": "Fort Worth", "combined_rate_usd_per_kgal": 30.0},
        ]
        scored = add_utility_cost_pressure_scores(rows)
        by_city = {row["city"]: row["utility_cost_pressure_score"] for row in scored}

        self.assertEqual(by_city["Austin"], 0.0)
        self.assertEqual(by_city["Dallas"], 0.5)
        self.assertEqual(by_city["Fort Worth"], 1.0)


if __name__ == "__main__":
    unittest.main()
