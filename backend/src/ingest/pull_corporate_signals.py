"""Manual/semi-manual ingest helper for corporate enrichment data."""

from __future__ import annotations

from src.config import CORPORATE_RAW_DIR, ensure_data_directories


def run() -> None:
    """
    Guardrail entrypoint for real-data workflows.

    This helper intentionally does not generate dummy rows. Populate
    the SEC/SBTi/LEED raw CSV snapshots from verified sources.
    """
    ensure_data_directories()
    raise RuntimeError(
        "No auto-generated corporate ingest is enabled. Populate:\n"
        f"- {CORPORATE_RAW_DIR / 'sec_entities_raw.csv'}\n"
        f"- {CORPORATE_RAW_DIR / 'sbti_companies_raw.csv'}\n"
        f"- {CORPORATE_RAW_DIR / 'leed_projects_raw.csv'}\n"
        "with real source-backed data first."
    )


if __name__ == "__main__":
    run()
