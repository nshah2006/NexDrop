"""Minimal FastAPI app for RainTwin enrichment endpoints."""

from __future__ import annotations

from fastapi import FastAPI

from src.api.routes.corporate import router as corporate_router
from src.api.routes.digital_twin import router as digital_twin_router
from src.api.routes.financial import router as financial_router
from src.api.routes.investment_analysis import router as investment_analysis_router
from src.api.routes.regulatory import router as regulatory_router
from src.api.routes.scenario import router as scenario_router

app = FastAPI(title="RainTwin API", version="0.1.0")

app.include_router(financial_router)
app.include_router(regulatory_router)
app.include_router(corporate_router)
app.include_router(digital_twin_router)
app.include_router(investment_analysis_router)
app.include_router(scenario_router)


@app.get("/health")
def health() -> dict[str, str]:
    """Simple health endpoint for local checks."""
    return {"status": "ok"}
