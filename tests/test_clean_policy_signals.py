"""Unit tests for policy support mapping and incentive parsing."""

import unittest

from src.clean.clean_policy_signals import map_support_level, parse_incentive_flag


class PolicySignalCleaningTests(unittest.TestCase):
    """Tests for deterministic policy normalization behavior."""

    def test_map_support_level_values(self) -> None:
        """Support level text should map to expected 0-1 scores."""
        self.assertEqual(map_support_level("none"), 0.0)
        self.assertEqual(map_support_level("low"), 0.33)
        self.assertEqual(map_support_level("medium"), 0.66)
        self.assertEqual(map_support_level("high"), 1.0)

    def test_parse_incentive_flag_values(self) -> None:
        """Mixed truthy/falsy flag values should parse to boolean."""
        self.assertTrue(parse_incentive_flag("yes"))
        self.assertTrue(parse_incentive_flag("1"))
        self.assertFalse(parse_incentive_flag("no"))
        self.assertFalse(parse_incentive_flag(""))


if __name__ == "__main__":
    unittest.main()
