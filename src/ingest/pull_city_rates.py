"""Manual/semi-manual ingest helper for city financial rates."""

from __future__ import annotations

from src.config import FINANCIAL_RAW_DIR, ensure_data_directories


def run() -> None:
    """
    Guardrail entrypoint for real-data workflows.

    This helper intentionally does not generate dummy rows. Populate
    data/raw/financial/city_rates_raw.csv from official source references.
    """
    ensure_data_directories()
    target_path = FINANCIAL_RAW_DIR / "city_rates_raw.csv"
    raise RuntimeError(
        "No auto-generated financial ingest is enabled. "
        f"Populate {target_path} with real source-backed city utility rates first."
    )


if __name__ == "__main__":
    run()
