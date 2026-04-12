export interface Building {
  id: string;
  sourceId: number;
  name: string | null;
  address: string | null;
  city: string | null;
  industry: string | null;
  lat: number | null;
  lng: number | null;
  roofArea: number | null; // sq ft
  hasCoolingTower: boolean | null;
  coolingTowerConfidence: number | null; // 0-100
  viabilityScore: number | null; // 0-100
  confidenceScore: number | null; // 0-100
  rainfall: number | null; // inches per year
  waterRate: number | null; // $ per 1000 gallons
  sewerRate: number | null; // $ per 1000 gallons
  utilityRateKgal: number | null;
  scarcityScoreIndex: number | null;
  impactFeeCreditEligible: boolean | null;
  stormwaterFeeAnnual: number | null;
  taxCreditPotential30pct: boolean | null;
  parentCompany: string | null;
  netZeroWaterGoal: boolean | null;
  leedCertificationLevel: string | null;
  strategicPriorityNotes: string | null;
  plusCode: string | null;
  createdAt: string | null;
  esgGoals: string | null;
  rainfallPatternMonthly?: RainfallMonthStat[];
  rainfallStatsLast12Months?: {
    min: number | null;
    avg: number | null;
    max: number | null;
  };
}

export interface RainfallMonthStat {
  month: string; // YYYY-MM
  min: number | null; // mm/month
  avg: number | null; // mm/month
  max: number | null; // mm/month
}

export const mockBuildings: Building[] = [];
