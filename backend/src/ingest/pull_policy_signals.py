"""Manual/semi-manual ingest helper for regulatory policy signals."""

from __future__ import annotations

from src.config import REGULATORY_RAW_DIR, ensure_data_directories


def run() -> None:
    """
    Guardrail entrypoint for real-data workflows.

    This helper intentionally does not generate dummy rows. Populate
    data/raw/regulatory/policy_signals_raw.csv from official policy sources.
    """
    ensure_data_directories()
    target_path = REGULATORY_RAW_DIR / "policy_signals_raw.csv"
    raise RuntimeError(
        "No auto-generated policy ingest is enabled. "
        f"Populate {target_path} with real source-backed policy data first."
    )


if __name__ == "__main__":
    run()
