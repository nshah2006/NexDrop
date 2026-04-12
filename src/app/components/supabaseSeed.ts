import { Building, RainfallMonthStat } from "./mockData";

interface BuildingTargetRow {
  id: number;
  full_plus_code: string | null;
  city: string | null;
  industry: string | null;
  parent_company: string | null;
  area_in_feet: number | null;
  confidence: number | null;
  cooling_tower_presence: boolean | null;
  cooling_tower_confidence: number | null;
  latitude: number | null;
  longitude: number | null;
  impact_fee_credit_eligible: boolean | null;
  stormwater_fee_annual: number | null;
  tax_credit_potential_30pct: boolean | null;
  scarcity_score_index: number | null;
  utility_rate_kgal: number | null;
  net_zero_water_goal: boolean | null;
  leed_certification_level: string | null;
  strategic_priority_notes: string | null;
  created_at: string | null;
}

interface BuildingPrecipRow {
  building_target_id: number;
  monthly_precip_min_avg_max: unknown;
}

interface CachedBuildingPayload {
  version: number;
  cachedAt: number;
  buildings: Building[];
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const BUILDING_CACHE_KEY = "hacksmu2026.buildingTargets.v2";
const BUILDING_CACHE_VERSION = 3;
const BUILDING_CACHE_STALE_MS = 30 * 60 * 1000;

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isFiniteInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value);

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const toNullableNumber = (value: unknown): number | null => {
  if (isFiniteNumber(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
};

const toNullableBoolean = (value: unknown): boolean | null => {
  if (typeof value === "boolean") {
    return value;
  }
  return null;
};

const toNullableText = (value: unknown): string | null => {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const toNullablePercentScore = (value: unknown): number | null => {
  const numeric = toNullableNumber(value);
  if (numeric === null) {
    return null;
  }
  if (numeric >= 0 && numeric <= 1) {
    return Math.round(numeric * 100);
  }
  return Math.round(clamp(numeric, 0, 100));
};

const getDaysInMonth = (monthKey: string): number => {
  const [yearText, monthText] = monthKey.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return 30;
  }
  return new Date(year, month, 0).getDate();
};

const parseMonthStats = (raw: unknown): RainfallMonthStat[] => {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .map((entry): RainfallMonthStat | null => {
      if (typeof entry !== "object" || entry === null) {
        return null;
      }

      const candidate = entry as {
        month?: unknown;
        min?: unknown;
        avg?: unknown;
        max?: unknown;
      };

      if (typeof candidate.month !== "string") {
        return null;
      }

      return {
        month: candidate.month,
        min: toNullableNumber(candidate.min),
        avg: toNullableNumber(candidate.avg),
        max: toNullableNumber(candidate.max),
      };
    })
    .filter((entry): entry is RainfallMonthStat => entry !== null)
    .sort((a, b) => a.month.localeCompare(b.month));
};

const computeAnnualRainfallInches = (months: RainfallMonthStat[]): number | null => {
  const annualMillimeters = months.reduce((total, month) => {
    if (!isFiniteNumber(month.avg)) {
      return total;
    }
    return total + month.avg * getDaysInMonth(month.month);
  }, 0);

  if (annualMillimeters <= 0) {
    return null;
  }

  return Number((annualMillimeters / 25.4).toFixed(1));
};

const computeRainfallSummary = (months: RainfallMonthStat[]): Building["rainfallStatsLast12Months"] => {
  const minValues = months
    .map((month) => month.min)
    .filter((value): value is number => isFiniteNumber(value));
  const avgValues = months
    .map((month) => month.avg)
    .filter((value): value is number => isFiniteNumber(value));
  const maxValues = months
    .map((month) => month.max)
    .filter((value): value is number => isFiniteNumber(value));

  return {
    min: minValues.length > 0 ? Number(Math.min(...minValues).toFixed(2)) : null,
    avg:
      avgValues.length > 0
        ? Number((avgValues.reduce((sum, current) => sum + current, 0) / avgValues.length).toFixed(2))
        : null,
    max: maxValues.length > 0 ? Number(Math.max(...maxValues).toFixed(2)) : null,
  };
};

const formatCoordinate = (value: number, positiveSuffix: string, negativeSuffix: string): string =>
  `${Math.abs(value).toFixed(4)}${value >= 0 ? positiveSuffix : negativeSuffix}`;

const buildAddress = (lat: number | null, lng: number | null): string | null => {
  if (!isFiniteNumber(lat) || !isFiniteNumber(lng)) {
    return null;
  }
  return `${formatCoordinate(lat, "N", "S")}, ${formatCoordinate(lng, "E", "W")}`;
};

const hasBrowserStorage = (): boolean =>
  typeof window !== "undefined" && typeof window.localStorage !== "undefined";

const isBuildingRecord = (value: unknown): value is Building => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<Building>;
  return typeof candidate.id === "string" && isFiniteInteger(candidate.sourceId);
};

const toCachedPayload = (raw: unknown): CachedBuildingPayload | null => {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }

  const candidate = raw as Partial<CachedBuildingPayload>;
  if (candidate.version !== BUILDING_CACHE_VERSION) {
    return null;
  }

  if (!isFiniteInteger(candidate.cachedAt) || !Array.isArray(candidate.buildings)) {
    return null;
  }

  if (!candidate.buildings.every((building) => isBuildingRecord(building))) {
    return null;
  }

  return {
    version: BUILDING_CACHE_VERSION,
    cachedAt: candidate.cachedAt,
    buildings: candidate.buildings,
  };
};

const getCachePayload = (): CachedBuildingPayload | null => {
  if (!hasBrowserStorage()) {
    return null;
  }

  try {
    const serialized = window.localStorage.getItem(BUILDING_CACHE_KEY);
    if (!serialized) {
      return null;
    }

    const parsed = JSON.parse(serialized) as unknown;
    return toCachedPayload(parsed);
  } catch {
    return null;
  }
};

const saveCachePayload = (buildings: Building[]): CachedBuildingPayload => {
  const payload: CachedBuildingPayload = {
    version: BUILDING_CACHE_VERSION,
    cachedAt: Date.now(),
    buildings,
  };

  if (hasBrowserStorage()) {
    try {
      window.localStorage.setItem(BUILDING_CACHE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write failures and keep network result in memory.
    }
  }

  return payload;
};

export const readCachedBuildings = (): { buildings: Building[]; cachedAt: number } | null => {
  const payload = getCachePayload();
  if (!payload) {
    return null;
  }

  return {
    buildings: payload.buildings,
    cachedAt: payload.cachedAt,
  };
};

export const isBuildingCacheStale = (cachedAt: number): boolean =>
  Date.now() - cachedAt > BUILDING_CACHE_STALE_MS;

const fetchSupabaseRowsPaged = async <T>(path: string, pageSize = 1000): Promise<T[]> => {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error("VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are required for Supabase data fetch.");
  }

  const baseUrl = SUPABASE_URL.replace(/\/$/, "");
  const allRows: T[] = [];
  let rangeStart = 0;

  while (true) {
    const rangeEnd = rangeStart + pageSize - 1;
    const response = await fetch(`${baseUrl}${path}`, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Range-Unit": "items",
        Range: `${rangeStart}-${rangeEnd}`,
      },
    });

    if (response.status === 416) {
      break;
    }

    if (!response.ok) {
      throw new Error(`Supabase request failed (${response.status}): ${response.statusText}`);
    }

    const payload: unknown = await response.json();
    if (!Array.isArray(payload) || payload.length === 0) {
      break;
    }

    allRows.push(...(payload as T[]));

    if (payload.length < pageSize) {
      break;
    }

    rangeStart += pageSize;
  }

  return allRows;
};

const mapBuildingTargetToBuilding = (target: BuildingTargetRow, monthlyStats: RainfallMonthStat[]): Building => {
  const lat = toNullableNumber(target.latitude);
  const lng = toNullableNumber(target.longitude);
  const utilityRateKgal = toNullableNumber(target.utility_rate_kgal);
  const coolingTowerConfidenceRaw = toNullableNumber(target.cooling_tower_confidence);

  return {
    id: `supabase-${target.id}`,
    sourceId: target.id,
    name: toNullableText(target.parent_company),
    address: buildAddress(lat, lng),
    city: toNullableText(target.city),
    industry: toNullableText(target.industry),
    lat,
    lng,
    roofArea: toNullableNumber(target.area_in_feet),
    hasCoolingTower:
      coolingTowerConfidenceRaw === null
        ? toNullableBoolean(target.cooling_tower_presence)
        : coolingTowerConfidenceRaw > 1,
    coolingTowerConfidence: coolingTowerConfidenceRaw,
    viabilityScore: toNullablePercentScore(target.scarcity_score_index),
    confidenceScore: toNullablePercentScore(target.confidence),
    rainfall: computeAnnualRainfallInches(monthlyStats),
    waterRate: utilityRateKgal,
    sewerRate: null,
    utilityRateKgal,
    scarcityScoreIndex: toNullableNumber(target.scarcity_score_index),
    impactFeeCreditEligible: toNullableBoolean(target.impact_fee_credit_eligible),
    stormwaterFeeAnnual: toNullableNumber(target.stormwater_fee_annual),
    taxCreditPotential30pct: toNullableBoolean(target.tax_credit_potential_30pct),
    parentCompany: toNullableText(target.parent_company),
    netZeroWaterGoal: toNullableBoolean(target.net_zero_water_goal),
    leedCertificationLevel: toNullableText(target.leed_certification_level),
    strategicPriorityNotes: toNullableText(target.strategic_priority_notes),
    plusCode: toNullableText(target.full_plus_code),
    createdAt: toNullableText(target.created_at),
    esgGoals: toNullableText(target.strategic_priority_notes),
    rainfallPatternMonthly: monthlyStats,
    rainfallStatsLast12Months: computeRainfallSummary(monthlyStats),
  };
};

const fetchAllSupabaseBuildings = async (): Promise<Building[]> => {
  const targetRows = await fetchSupabaseRowsPaged<BuildingTargetRow>(
    "/rest/v1/building_targets?select=id,full_plus_code,city,industry,parent_company,area_in_feet,confidence,cooling_tower_presence,cooling_tower_confidence,latitude,longitude,impact_fee_credit_eligible,stormwater_fee_annual,tax_credit_potential_30pct,scarcity_score_index,utility_rate_kgal,net_zero_water_goal,leed_certification_level,strategic_priority_notes,created_at&order=id.asc"
  );

  const precipRows = await fetchSupabaseRowsPaged<BuildingPrecipRow>(
    "/rest/v1/building_precip_monthly?select=building_target_id,monthly_precip_min_avg_max&order=building_target_id.asc"
  );

  const precipByTargetId = new Map<number, RainfallMonthStat[]>();
  precipRows.forEach((precipRow) => {
    precipByTargetId.set(precipRow.building_target_id, parseMonthStats(precipRow.monthly_precip_min_avg_max).slice(-12));
  });

  return targetRows.map((targetRow) => {
    const monthlyStats = precipByTargetId.get(targetRow.id) ?? [];
    return mapBuildingTargetToBuilding(targetRow, monthlyStats);
  });
};

export async function refreshSupabaseBuildings(): Promise<{ buildings: Building[]; cachedAt: number }> {
  const buildings = await fetchAllSupabaseBuildings();
  const payload = saveCachePayload(buildings);

  return {
    buildings: payload.buildings,
    cachedAt: payload.cachedAt,
  };
}
