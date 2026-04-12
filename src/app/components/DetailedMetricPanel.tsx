import { motion, AnimatePresence } from "motion/react";
import { X, Droplets, Building2, Leaf, DollarSign } from "lucide-react";
import { Building } from "./mockData";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface DetailedMetricPanelProps {
  building: Building;
  metricType: "rainfall" | "roofArea" | "utilityRates" | "esgGoals" | null;
  onClose: () => void;
}

const NULL_TEXT = "null";

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const formatRainfallMonthLabel = (monthKey: string, monthFormat: "short" | "long" = "short"): string => {
  const [yearText, monthText] = monthKey.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return monthKey;
  }

  const date = new Date(Date.UTC(year, month - 1, 1));
  return date.toLocaleDateString("en-US", {
    month: monthFormat,
    timeZone: "UTC",
  });
};

const formatText = (value: string | null | undefined): string => {
  if (typeof value !== "string") {
    return NULL_TEXT;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : NULL_TEXT;
};

const formatBoolean = (value: boolean | null | undefined): string => {
  if (value === true) {
    return "true";
  }
  if (value === false) {
    return "false";
  }
  return NULL_TEXT;
};

const formatCurrency = (value: number | null | undefined): string => {
  if (!isFiniteNumber(value)) {
    return NULL_TEXT;
  }
  return `$${value.toFixed(2)}`;
};

const formatRate = (value: number | null | undefined): string => {
  if (!isFiniteNumber(value)) {
    return NULL_TEXT;
  }
  return `$${value.toFixed(2)}/1,000 gal`;
};

const formatSquareFeet = (value: number | null | undefined): string => {
  if (!isFiniteNumber(value)) {
    return NULL_TEXT;
  }
  return `${Math.round(value).toLocaleString()} sq ft`;
};

const formatPercent = (value: number | null | undefined): string => {
  if (!isFiniteNumber(value)) {
    return NULL_TEXT;
  }
  return `${Math.round(value)}%`;
};

const formatRainfallStat = (value: number | null | undefined): string => {
  if (!isFiniteNumber(value)) {
    return NULL_TEXT;
  }
  return `${value.toFixed(2)} mm/month`;
};

const formatRainfallInches = (value: number | null | undefined): string => {
  if (!isFiniteNumber(value)) {
    return NULL_TEXT;
  }
  return `${value.toFixed(1)} in/year`;
};

const formatRainfallMaxStat = (value: number | null | undefined, monthLabel: string | null): string => {
  if (!isFiniteNumber(value)) {
    return NULL_TEXT;
  }
  if (!monthLabel) {
    return `(${value.toFixed(2)} mm/month)`;
  }
  return `(${value.toFixed(2)} mm/month in ${monthLabel})`;
};

const formatCreatedAt = (value: string | null | undefined): string => {
  if (typeof value !== "string" || value.trim() === "") {
    return NULL_TEXT;
  }

  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return NULL_TEXT;
  }

  return parsedDate.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const computeRainfallStatsFromPattern = (pattern: Array<{ min: number | null; avg: number | null; max: number | null }>) => {
  const minValues = pattern
    .map((entry) => entry.min)
    .filter((value): value is number => isFiniteNumber(value));
  const avgValues = pattern
    .map((entry) => entry.avg)
    .filter((value): value is number => isFiniteNumber(value));
  const maxValues = pattern
    .map((entry) => entry.max)
    .filter((value): value is number => isFiniteNumber(value));

  return {
    min: minValues.length > 0 ? Math.min(...minValues) : null,
    avg: avgValues.length > 0 ? avgValues.reduce((sum, current) => sum + current, 0) / avgValues.length : null,
    max: maxValues.length > 0 ? Math.max(...maxValues) : null,
  };
};

export function DetailedMetricPanel({ building, metricType, onClose }: DetailedMetricPanelProps) {
  if (!metricType) {
    return null;
  }

  const rainfallPatternMonthly = (building.rainfallPatternMonthly ?? []).slice(-12);

  const rainfallPatternData = rainfallPatternMonthly.map((entry) => ({
    month: formatRainfallMonthLabel(entry.month, "short"),
    monthLong: formatRainfallMonthLabel(entry.month, "long"),
    min: entry.min,
    avg: entry.avg,
    max: entry.max,
  }));

  const maxRainfallEntry = rainfallPatternMonthly.reduce<{ month: string; max: number } | null>((currentMax, entry) => {
    if (!isFiniteNumber(entry.max)) {
      return currentMax;
    }
    if (!currentMax || entry.max > currentMax.max) {
      return { month: entry.month, max: entry.max };
    }
    return currentMax;
  }, null);

  const maxRainfallMonthLabel = maxRainfallEntry ? formatRainfallMonthLabel(maxRainfallEntry.month, "long") : null;

  const computedRainfallStats = computeRainfallStatsFromPattern(rainfallPatternMonthly);
  const rainfallStats = building.rainfallStatsLast12Months ?? computedRainfallStats;

  const annualPotentialGallons =
    isFiniteNumber(building.roofArea) && isFiniteNumber(building.rainfall)
      ? building.roofArea * building.rainfall * 0.623
      : null;

  const utilityRateKgal = isFiniteNumber(building.utilityRateKgal) ? building.utilityRateKgal : building.waterRate;

  const renderContent = () => {
    switch (metricType) {
      case "rainfall":
        return (
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-[#1A1A1A]">
                <Droplets size={24} className="text-[#F4F4F4]" />
              </div>
              <div className="flex-1">
                <h3 style={{ fontSize: "20px", fontWeight: 600 }} className="mb-2">
                  Annual Rainfall Analysis
                </h3>
                <p style={{ fontSize: "13px", lineHeight: "1.6" }} className="text-[#6B6B6B]">
                  Last 12 months of min/avg/max precipitation from building_precip_monthly, including current month
                </p>
              </div>
            </div>

            <div className="p-6 border border-[#1A1A1A]/10 bg-[#F4F4F4]">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-4">
                RAINFALL PATTERN
              </div>
              {rainfallPatternData.length === 0 ? (
                <div className="p-5 border border-[#1A1A1A]/10 bg-white" style={{ fontSize: "13px" }}>
                  {NULL_TEXT}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={320}>
                  <LineChart data={rainfallPatternData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1A1A1A20" />
                    <XAxis dataKey="month" style={{ fontSize: "11px" }} stroke="#1A1A1A" />
                    <YAxis
                      style={{ fontSize: "11px" }}
                      stroke="#1A1A1A"
                      label={{ value: "mm/month", angle: -90, position: "insideLeft", style: { fontSize: "11px" } }}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#FFFFFF", border: "1px solid #1A1A1A", fontSize: "12px" }}
                      labelFormatter={(label, payload: any[]) => payload?.[0]?.payload?.monthLong || String(label)}
                      formatter={(value) =>
                        typeof value === "number" && Number.isFinite(value) ? `${value.toFixed(2)} mm/month` : NULL_TEXT
                      }
                    />
                    <Line type="monotone" dataKey="min" stroke="#6B6B6B" strokeWidth={1.5} dot={false} name="Min" />
                    <Line type="monotone" dataKey="avg" stroke="#1A1A1A" strokeWidth={2} dot={false} name="Avg" />
                    <Line type="monotone" dataKey="max" stroke="#4A4A4A" strokeWidth={1.5} dot={false} name="Max" />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="grid grid-cols-4 gap-4">
              <div className="p-4 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  MIN (12M)
                </div>
                <div style={{ fontSize: "16px", fontWeight: 600 }} className="font-mono">
                  {formatRainfallStat(rainfallStats.min)}
                </div>
              </div>
              <div className="p-4 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  AVG (12M)
                </div>
                <div style={{ fontSize: "16px", fontWeight: 600 }} className="font-mono">
                  {formatRainfallStat(rainfallStats.avg)}
                </div>
              </div>
              <div className="p-4 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  MAX (12M)
                </div>
                <div style={{ fontSize: "14px", fontWeight: 600 }} className="font-mono">
                  {formatRainfallMaxStat(rainfallStats.max, maxRainfallMonthLabel)}
                </div>
              </div>
              <div className="p-4 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  ANNUAL (DERIVED)
                </div>
                <div style={{ fontSize: "16px", fontWeight: 600 }} className="font-mono">
                  {formatRainfallInches(building.rainfall)}
                </div>
              </div>
            </div>
          </div>
        );

      case "roofArea":
        return (
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-[#1A1A1A]">
                <Building2 size={24} className="text-[#F4F4F4]" />
              </div>
              <div className="flex-1">
                <h3 style={{ fontSize: "20px", fontWeight: 600 }} className="mb-2">
                  Roof Area Analysis
                </h3>
                <p style={{ fontSize: "13px", lineHeight: "1.6" }} className="text-[#6B6B6B]">
                  Direct building_targets attributes with derived annual collection potential
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="p-5 border border-[#1A1A1A]/10 bg-[#F4F4F4]">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  TOTAL ROOF AREA
                </div>
                <div style={{ fontSize: "24px", fontWeight: 600 }} className="font-mono">
                  {formatSquareFeet(building.roofArea)}
                </div>
              </div>
              <div className="p-5 border border-[#1A1A1A]/10 bg-[#F4F4F4]">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  COOLING TOWER DETECTED
                </div>
                <div style={{ fontSize: "24px", fontWeight: 600 }} className="font-mono">
                  {formatBoolean(building.hasCoolingTower)}
                </div>
              </div>
              <div className="p-5 border border-[#1A1A1A]/10 bg-[#F4F4F4]">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  COOLING TOWER CONFIDENCE
                </div>
                <div style={{ fontSize: "24px", fontWeight: 600 }} className="font-mono">
                  {formatPercent(building.coolingTowerConfidence)}
                </div>
              </div>
            </div>

            <div className="p-6 border border-[#1A1A1A]/10">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-4">
                SITE DATA
              </div>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }}>Derived Annual Potential</span>
                  <span style={{ fontSize: "12px", fontWeight: 500 }} className="font-mono">
                    {isFiniteNumber(annualPotentialGallons) ? `${annualPotentialGallons.toFixed(0)} gal/year` : NULL_TEXT}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }}>Coordinates Address</span>
                  <span style={{ fontSize: "12px", fontWeight: 500 }} className="font-mono">
                    {formatText(building.address)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }}>Plus Code</span>
                  <span style={{ fontSize: "12px", fontWeight: 500 }} className="font-mono">
                    {formatText(building.plusCode)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }}>City</span>
                  <span style={{ fontSize: "12px", fontWeight: 500 }} className="font-mono">
                    {formatText(building.city)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );

      case "utilityRates":
        return (
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-[#1A1A1A]">
                <DollarSign size={24} className="text-[#F4F4F4]" />
              </div>
              <div className="flex-1">
                <h3 style={{ fontSize: "20px", fontWeight: 600 }} className="mb-2">
                  Utility Rate Analysis
                </h3>
                <p style={{ fontSize: "13px", lineHeight: "1.6" }} className="text-[#6B6B6B]">
                  Direct utility and policy-related attributes from building_targets
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="p-5 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  UTILITY RATE (KGAL)
                </div>
                <div style={{ fontSize: "20px", fontWeight: 600 }} className="font-mono">
                  {formatRate(utilityRateKgal)}
                </div>
              </div>
              <div className="p-5 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  SEWER RATE
                </div>
                <div style={{ fontSize: "20px", fontWeight: 600 }} className="font-mono">
                  {formatRate(building.sewerRate)}
                </div>
              </div>
              <div className="p-5 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  STORMWATER FEE (ANNUAL)
                </div>
                <div style={{ fontSize: "20px", fontWeight: 600 }} className="font-mono">
                  {formatCurrency(building.stormwaterFeeAnnual)}
                </div>
              </div>
            </div>

            <div className="p-6 border border-[#1A1A1A]/10 bg-[#F4F4F4]">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-4">
                POLICY FLAGS
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span style={{ fontSize: "12px" }}>Impact Fee Credit Eligible</span>
                  <span style={{ fontSize: "13px", fontWeight: 600 }} className="font-mono">
                    {formatBoolean(building.impactFeeCreditEligible)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span style={{ fontSize: "12px" }}>Tax Credit Potential 30%</span>
                  <span style={{ fontSize: "13px", fontWeight: 600 }} className="font-mono">
                    {formatCurrency(building.taxCreditPotential30pct)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span style={{ fontSize: "12px" }}>Scarcity Score Index</span>
                  <span style={{ fontSize: "13px", fontWeight: 600 }} className="font-mono">
                    {isFiniteNumber(building.scarcityScoreIndex) ? building.scarcityScoreIndex.toFixed(3) : NULL_TEXT}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 border border-[#1A1A1A] bg-white">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-2">
                STRATEGIC NOTES
              </div>
              <p style={{ fontSize: "12px", lineHeight: "1.6" }}>
                {formatText(building.strategicPriorityNotes)}
              </p>
            </div>
          </div>
        );

      case "esgGoals":
        return (
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-[#1A1A1A]">
                <Leaf size={24} className="text-[#F4F4F4]" />
              </div>
              <div className="flex-1">
                <h3 style={{ fontSize: "20px", fontWeight: 600 }} className="mb-2">
                  ESG & Sustainability Profile
                </h3>
                <p style={{ fontSize: "13px", lineHeight: "1.6" }} className="text-[#6B6B6B]">
                  Raw sustainability-related fields from building_targets
                </p>
              </div>
            </div>

            <div className="p-5 border border-[#1A1A1A]/10 bg-[#F4F4F4]">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-3">
                STRATEGIC PRIORITY NOTES
              </div>
              <p style={{ fontSize: "14px", lineHeight: "1.8" }}>
                {formatText(building.esgGoals)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-5 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-3">
                  NET ZERO WATER GOAL
                </div>
                <div style={{ fontSize: "18px", fontWeight: 600 }} className="mb-2">
                  {formatBoolean(building.netZeroWaterGoal)}
                </div>
              </div>
              <div className="p-5 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-3">
                  LEED CERTIFICATION
                </div>
                <div style={{ fontSize: "18px", fontWeight: 600 }} className="mb-2">
                  {formatText(building.leedCertificationLevel)}
                </div>
              </div>
              <div className="p-5 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-3">
                  PARENT COMPANY
                </div>
                <div style={{ fontSize: "18px", fontWeight: 600 }} className="mb-2">
                  {formatText(building.parentCompany)}
                </div>
              </div>
              <div className="p-5 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-3">
                  INDUSTRY
                </div>
                <div style={{ fontSize: "18px", fontWeight: 600 }} className="mb-2">
                  {formatText(building.industry)}
                </div>
              </div>
              <div className="p-5 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-3">
                  SOURCE CREATED AT
                </div>
                <div style={{ fontSize: "18px", fontWeight: 600 }} className="mb-2">
                  {formatCreatedAt(building.createdAt)}
                </div>
              </div>
              <div className="p-5 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-3">
                  VIABILITY SCORE
                </div>
                <div style={{ fontSize: "18px", fontWeight: 600 }} className="mb-2">
                  {isFiniteNumber(building.viabilityScore) ? `${Math.round(building.viabilityScore)}/100` : NULL_TEXT}
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-[#1A1A1A]/60 z-50 flex items-center justify-center p-8"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 20 }}
          onClick={(event) => event.stopPropagation()}
          className="bg-white border border-[#1A1A1A] max-w-4xl w-full max-h-[85vh] overflow-hidden flex flex-col"
        >
          <div className="p-6 border-b border-[#1A1A1A]/10 flex items-center justify-between">
            <div>
              <div style={{ fontSize: "11px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-1 font-mono">
                DETAILED_ANALYSIS
              </div>
              <div style={{ fontSize: "16px", fontWeight: 600 }}>
                {formatText(building.name)}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-[#F4F4F4] transition-colors"
            >
              <X size={24} className="text-[#1A1A1A]" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-8">
            {renderContent()}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
