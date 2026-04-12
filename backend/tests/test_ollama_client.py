"""Tests for Ollama investment analysis hardening behavior."""

from __future__ import annotations

import unittest
from unittest.mock import Mock, patch

from src.services.ollama_client import (
    FALLBACK_INVESTMENT_ANALYSIS,
    MAX_ANALYSIS_CHARS,
    generate_investment_analysis,
)


class OllamaClientTests(unittest.TestCase):
    """Validate output cleanup, truncation, and fallback behavior."""

    @patch("src.services.ollama_client.requests.post")
    def test_long_response_truncates_to_150_chars(self, mock_post: Mock) -> None:
        """Long model outputs should be clipped deterministically."""
        mock_response = Mock()
        mock_response.raise_for_status.return_value = None
        mock_response.json.return_value = {
            "response": (
                "High viability with strong savings and policy support for long-term upside. "
                "This additional tail text should be truncated safely."
            )
        }
        mock_post.return_value = mock_response

        result = generate_investment_analysis(
            {
                "viability_score": 0.91,
                "estimated_annual_savings_usd": 12000,
                "policy_support_score": 0.7,
            }
        )

        self.assertIsNotNone(result)
        self.assertLessEqual(len(result or ""), MAX_ANALYSIS_CHARS)
        self.assertNotIn("\n", result or "")

    @patch("src.services.ollama_client.requests.post")
    def test_newline_cleanup_and_unwrap_quotes(self, mock_post: Mock) -> None:
        """Output should be one-line text without wrappers or markdown prefixes."""
        mock_response = Mock()
        mock_response.raise_for_status.return_value = None
        mock_response.json.return_value = {
            "response": '"Summary:  -  High viability\nwith  strong   savings and supportive policy."'
        }
        mock_post.return_value = mock_response

        result = generate_investment_analysis(
            {
                "viability_tier": "High",
                "estimated_annual_savings_usd": 9000,
                "policy_support_score": 0.8,
            }
        )

        self.assertIsNotNone(result)
        self.assertNotIn("\n", result or "")
        self.assertNotIn("  ", result or "")
        self.assertFalse((result or "").startswith('"'))
        self.assertFalse((result or "").endswith('"'))
        self.assertNotIn("Summary:", result or "")

    @patch("src.services.ollama_client.requests.post")
    def test_empty_model_response_uses_fallback(self, mock_post: Mock) -> None:
        """Empty Ollama text should degrade to deterministic fallback sentence."""
        mock_response = Mock()
        mock_response.raise_for_status.return_value = None
        mock_response.json.return_value = {"response": "   "}
        mock_post.return_value = mock_response

        result = generate_investment_analysis({"viability_score": 0.55})
        self.assertEqual(result, FALLBACK_INVESTMENT_ANALYSIS)

    @patch("src.services.ollama_client.requests.post")
    def test_missing_feature_inputs_use_fallback_without_request(self, mock_post: Mock) -> None:
        """If no supported features exist, fallback should be returned immediately."""
        result = generate_investment_analysis({})
        self.assertEqual(result, FALLBACK_INVESTMENT_ANALYSIS)
        mock_post.assert_not_called()


if __name__ == "__main__":
    unittest.main()
