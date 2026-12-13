// Mirrors backend/src/scoring/water_capture.py, roi.py and viability.py so the
// landing page runs the same arithmetic the pipeline does.

export const RUNOFF_COEFFICIENT = 0.85;
export const GALLONS_PER_SQFT_INCH = 0.623;
/** 2,500 m³ — a regulation 50 m pool. */
export const OLYMPIC_POOL_GALLONS = 660_000;

export const annualCaptureGallons = (roofSqft: number, rainfallInches: number): number =>
  Math.max(0, roofSqft) * Math.max(0, rainfallInches) * RUNOFF_COEFFICIENT * GALLONS_PER_SQFT_INCH;

export const annualSavingsUsd = (gallons: number, ratePerKgal: number): number =>
  (Math.max(0, gallons) / 1000) * Math.max(0, ratePerKgal);

export interface Signal {
  key: string;
  label: string;
  weight: number;
  feeds: string;
}

export const SIGNALS: Signal[] = [
  {
    key: "roof_area",
    label: "Roof area",
    weight: 25,
    feeds: "Catchment measured from the building footprint, normalized from 0 to 200,000 sq ft.",
  },
  {
    key: "utility_cost_pressure",
    label: "Utility cost pressure",
    weight: 20,
    feeds: "Local water and wastewater rates. The more each gallon costs, the faster capture pays back.",
  },
  {
    key: "rainfall",
    label: "Rainfall",
    weight: 15,
    feeds: "Annual rainfall from monthly precipitation history, normalized from 0 to 60 inches.",
  },
  {
    key: "flood_risk",
    label: "Flood risk",
    weight: 10,
    feeds: "Stormwater exposure, where holding water on site also cuts runoff and fees.",
  },
  {
    key: "policy_support",
    label: "Policy support",
    weight: 10,
    feeds: "City and state signals that encourage or require rainwater harvesting.",
  },
  {
    key: "tax_incentive",
    label: "Tax incentive",
    weight: 10,
    feeds: "Impact-fee credit eligibility and 30% tax-credit potential on the system cost.",
  },
  {
    key: "esg_signal",
    label: "ESG signal",
    weight: 10,
    feeds: "The parent company's public commitments: net-zero water goals and LEED level.",
  },
];

export const formatInt = (value: number): string => Math.round(value).toLocaleString("en-US");

export const formatCompactGallons = (value: number): string => {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}K`;
  return formatInt(value);
};
