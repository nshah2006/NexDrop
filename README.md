## Enrichment Pipeline (Corporate / Regulatory / Financial)

This lane complements the base geospatial building layer by adding non-geospatial enrichment signals and scoring outputs.

### Scope
- Ingest external city-rate, policy, and corporate signals into `data/raw/`
- Clean and normalize each source into `data/processed/`
- Build final building-level enrichment features in `src/features/`
- Compute water-capture, ROI, and overall viability scores in `src/scoring/`
- Expose starter API route handlers in `src/api/routes/`

### Quick Start
Run modules in order from repo root using package/module execution:

```bash
python -m src.ingest.pull_city_rates
python -m src.ingest.pull_policy_signals
python -m src.ingest.pull_corporate_signals
python -m src.clean.clean_city_rates
python -m src.clean.clean_policy_signals
python -m src.clean.clean_corporate_signals
python -m src.features.build_final_building_features
```

Scoring helpers are imported from `src/scoring/` and route handler starters live in `src/api/routes/`.

### Execution Note
- Prefer `python -m ...` from repo root.
- Running cleaner scripts by direct file path (for example `python src/clean/clean_city_rates.py`) can lead to import resolution issues in some environments.
