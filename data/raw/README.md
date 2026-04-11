## RainTwin Raw Data Contracts

This folder stores **source-backed raw snapshots** for enrichment pipelines.

No dummy/sample/mock rows are allowed in these CSVs.
Use official references and keep each row traceable via `source_url` and notes.

### General Rules
- Keep headers exactly as documented below.
- Do not rename columns.
- Preserve source URLs for every row where possible.
- Keep values explicit; do not fill unknown values with fabricated numbers.
- If a value is unknown, leave it blank and document context in `notes`.

---

## `data/raw/financial/city_rates_raw.csv`

### Required columns
- `city` (**mandatory**)
- `water_rate_unit` (**mandatory**)
- `water_rate_value` (**mandatory**)
- `wastewater_rate_unit` (**mandatory**)
- `wastewater_rate_value` (**mandatory**)
- `source_url` (**mandatory**)
- `effective_date` (recommended, ISO date format `YYYY-MM-DD`)
- `notes` (optional)

### Source type
- Manual or semi-manual entry from official municipal utility documentation.

### Real source guidance
- Austin Water published rate schedules.
- Dallas Water Utilities published rate schedules.
- Fort Worth Water utility/rate documentation.

### Normalization expectations
- `city` should map to one of: Austin, Dallas, Fort Worth.
- Units should be standard utility-rate units recognized by cleaner (`usd_per_kgal`, `usd_per_ccf`, etc.).

---

## `data/raw/regulatory/policy_signals_raw.csv`

### Required columns
- `city` (**mandatory**)
- `state` (**mandatory**)
- `policy_type` (**mandatory**)
- `support_level` (**mandatory**, one of `none`, `low`, `medium`, `high`)
- `incentive_flag` (**mandatory**, boolean-like text such as `true/false`, `yes/no`, `1/0`)
- `incentive_description` (optional but recommended)
- `source_url` (**mandatory**)
- `notes` (optional)

### Source type
- Manual or semi-manual entry from official state and municipal policy references.

### Real source guidance
- Texas state policy/program references.
- Official city ordinance, conservation, and incentive program pages.

### Normalization expectations
- `city` should map to Austin, Dallas, or Fort Worth.
- `state` should be Texas/Tx.

---

## `data/raw/corporate/sec_entities_raw.csv`

### Required columns
- `corporate_entity_name` (**mandatory**)
- `climate_risk_disclosure_score` (**mandatory**; numeric score in `0-1` or `0-100`)
- `sec_source_url` (**mandatory**)
- `notes` (optional)

### Source type
- Semi-manual extraction from SEC filings/disclosure sources.

### Real source guidance
- SEC filing pages and related climate-risk disclosure references.

### Normalization expectations
- Use the reported legal entity/company name; cleaner will derive normalized names.

---

## `data/raw/corporate/sbti_companies_raw.csv`

### Required columns
- `corporate_entity_name` (**mandatory**)
- `sbti_flag` (**mandatory**, boolean-like text)
- `sbti_source_url` (**mandatory**)
- `notes` (optional)

### Source type
- Semi-manual snapshot from SBTi listings.

### Real source guidance
- Official SBTi company/target list references.

### Normalization expectations
- Company names should match entity naming used in SEC/LEED snapshots as closely as possible.

---

## `data/raw/corporate/leed_projects_raw.csv`

### Required columns
- `corporate_entity_name` (**mandatory**)
- `leed_flag` (**mandatory**, boolean-like text)
- `leed_source_url` (**mandatory**)
- `notes` (optional)

### Source type
- Semi-manual snapshot from LEED/USGBC references.

### Real source guidance
- USGBC/LEED project or owner listing pages.

### Normalization expectations
- Use consistent company naming for reliable merge with SEC/SBTi datasets.
