import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Building } from "./mockData";
import { X, Volume2, ChevronRight } from "lucide-react";
import { DetailedMetricPanel } from "./DetailedMetricPanel";

interface BuildingDetailsProps {
  building: Building | null;
  onClose: () => void;
}

const NULL_TEXT = "null";

const formatText = (value: string | null | undefined): string => {
  if (typeof value !== "string") {
    return NULL_TEXT;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : NULL_TEXT;
};

const formatSquareFeet = (value: number | null | undefined): string => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return NULL_TEXT;
  }
  return `${Math.round(value).toLocaleString()} sq ft`;
};

const formatRoofAreaShort = (value: number | null | undefined): string => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return NULL_TEXT;
  }
  return `${(value / 1000).toFixed(0)}K`;
};

const formatPercent = (value: number | null | undefined): string => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return NULL_TEXT;
  }
  return `${Math.round(value)}%`;
};

const formatRainfallInches = (value: number | null | undefined): string => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return NULL_TEXT;
  }
  return `${value.toFixed(1)}\"`;
};

const formatRate = (value: number | null | undefined): string => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return NULL_TEXT;
  }
  return `$${value.toFixed(2)}/1,000 gal`;
};
const formatCurrency = (value: number | null | undefined): string => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return NULL_TEXT;
  }
  return `$${Math.round(value).toLocaleString()}`;
};
const formatScore = (value: number | null | undefined): string => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return NULL_TEXT;
  }
  return `${Math.round(value)}`;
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

export function BuildingDetails({ building, onClose }: BuildingDetailsProps) {
  const [detailedMetric, setDetailedMetric] = useState<"rainfall" | "roofArea" | "utilityRates" | "esgGoals" | null>(null);

  if (!building) {
    return null;
  }

  const handleVoiceClick = () => {
    alert(
      `Voice brief for ${formatText(building.name)}:\n\n` +
        `Roof area: ${formatSquareFeet(building.roofArea)}\n` +
        `City: ${formatText(building.city)}\n` +
        `Industry: ${formatText(building.industry)}\n` +
        `Annual rainfall: ${formatRainfallInches(building.rainfall)}\n` +
        `Viability score: ${formatScore(building.viabilityScore)}\n` +
        `ESG notes: ${formatText(building.esgGoals)}`
    );
  };

  const matchLabel =
    typeof building.viabilityScore === "number" && Number.isFinite(building.viabilityScore)
      ? building.viabilityScore >= 90
        ? "HIGH"
        : "MEDIUM"
      : NULL_TEXT;

  return (
    <>
      <AnimatePresence>
        {detailedMetric && building && (
          <DetailedMetricPanel
            building={building}
            metricType={detailedMetric}
            onClose={() => setDetailedMetric(null)}
          />
        )}
      </AnimatePresence>

      <motion.div
        key="sidebar"
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="h-full bg-white border-l border-[#1A1A1A]/10 flex flex-col"
        style={{ width: "40%" }}
      >
        <div className="p-6 border-b border-[#1A1A1A]/10">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h2 style={{ fontSize: "18px", fontWeight: 500 }} className="mb-1">
                {formatText(building.name)}
              </h2>
              <p style={{ fontSize: "12px" }} className="text-[#6B6B6B]">
                {formatText(building.address)}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-[#F4F4F4] transition-colors"
            >
              <X size={20} className="text-[#1A1A1A]" />
            </button>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#1A1A1A]/10">
            <span style={{ fontSize: "11px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] font-mono uppercase">
              VIABILITY SCORE
            </span>
            <span style={{ fontSize: "20px", fontWeight: 600 }} className="font-mono">
              {formatScore(building.viabilityScore)}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setDetailedMetric("rainfall")}
                className="p-4 border border-[#1A1A1A]/10 hover:border-[#1A1A1A] hover:bg-[#F4F4F4] transition-all text-left group"
              >
                <div className="flex items-start justify-between mb-2">
                  <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] font-mono uppercase">
                    ANNUAL RAINFALL
                  </div>
                  <ChevronRight size={14} className="text-[#6B6B6B] group-hover:text-[#1A1A1A] transition-colors" />
                </div>
                <div style={{ fontSize: "24px", fontWeight: 600 }} className="font-mono">
                  {formatRainfallInches(building.rainfall)}
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  {formatText(building.city)} average
                </div>
              </button>

              <button
                onClick={() => setDetailedMetric("roofArea")}
                className="p-4 border border-[#1A1A1A]/10 hover:border-[#1A1A1A] hover:bg-[#F4F4F4] transition-all text-left group"
              >
                <div className="flex items-start justify-between mb-2">
                  <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] font-mono uppercase">
                    ROOF AREA
                  </div>
                  <ChevronRight size={14} className="text-[#6B6B6B] group-hover:text-[#1A1A1A] transition-colors" />
                </div>
                <div style={{ fontSize: "24px", fontWeight: 600 }} className="font-mono">
                  {formatRoofAreaShort(building.roofArea)}
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  sq ft
                </div>
              </button>
            </div>

            <button
              onClick={() => setDetailedMetric("utilityRates")}
              className="w-full p-4 border border-[#1A1A1A]/10 hover:border-[#1A1A1A] hover:bg-[#F4F4F4] transition-all text-left group"
            >
              <div className="flex items-start justify-between mb-2">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] font-mono uppercase">
                  UTILITY RATES
                </div>
                <ChevronRight size={14} className="text-[#6B6B6B] group-hover:text-[#1A1A1A] transition-colors" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span style={{ fontSize: "13px" }}>Water</span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono">
                    {formatRate(building.waterRate)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ fontSize: "13px" }}>Tax Credit Potential</span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono text-[#4A5D00]">
                    {building.taxCreditPotential30pct ? formatCurrency(building.taxCreditPotential30pct) : "-"}
                  </span>
                </div>
              </div>
            </button>

            <button
              onClick={() => setDetailedMetric("esgGoals")}
              className="w-full p-4 border border-[#1A1A1A]/10 hover:border-[#1A1A1A] hover:bg-[#F4F4F4] transition-all text-left group"
            >
              <div className="flex items-start justify-between mb-2">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] font-mono uppercase">
                  LEED CERT & TRUE DATA
                </div>
                <ChevronRight size={14} className="text-[#6B6B6B] group-hover:text-[#1A1A1A] transition-colors" />
              </div>
              <p style={{ fontSize: "13px", lineHeight: "1.6" }}>
                {formatText(building.esgGoals)}
              </p>
            </button>

            <div className="p-6 border border-[#1A1A1A] bg-[#F4F4F4]">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-4 font-mono uppercase">
                DATA WIDGET
              </div>

              <div className="space-y-3 pt-3">
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }} className="text-[#6B6B6B]">
                    Company Name
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono">
                    {formatText(building.parentCompany ?? building.name)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }} className="text-[#6B6B6B]">
                    Location Area
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono">
                    {formatText(building.city)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }} className="text-[#6B6B6B]">
                    Est. Roof Area
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono">
                    {formatSquareFeet(building.roofArea)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }} className="text-[#6B6B6B]">
                    Climate / Weather
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono">
                    {formatRainfallInches(building.rainfall)} Avg Rainfall
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }} className="text-[#6B6B6B]">
                    Industry
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono">
                    {formatText(building.industry)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }} className="text-[#6B6B6B]">
                    Cooling Tower
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono">
                    {building.hasCoolingTower !== null ? building.hasCoolingTower : "null"}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 border border-[#1A1A1A] bg-[#E8F5E9]">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500, color: "#2E7D32" }} className="mb-2 font-mono uppercase flex items-center justify-between">
                <span>AI INVESTMENT ANALYSIS</span>
                <span className="bg-[#4CAF50] text-white px-2 py-0.5 rounded text-[9px]">{matchLabel}</span>
              </div>
              <p style={{ fontSize: "13px", lineHeight: "1.6", color: "#1B5E20" }} className="mb-3">
                Data-backed profile for this record: viability score {formatScore(building.viabilityScore)}, utility rate {formatRate(building.waterRate)}, net-zero water goal {formatBoolean(building.netZeroWaterGoal)}, LEED level {formatText(building.leedCertificationLevel)}, and strategic notes "{formatText(building.strategicPriorityNotes)}".
              </p>
              <div style={{ fontSize: "10px", color: "#4CAF50" }} className="font-mono italic flex items-center gap-1">
                <span>✦</span>
                <span>Generated by ElevenLabs AI Agent</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-[#1A1A1A]/10">
          <button
            onClick={handleVoiceClick}
            className="w-full bg-[#1A1A1A] text-[#F4F4F4] py-4 flex items-center justify-center gap-3 hover:bg-[#2A2A2A] transition-colors"
          >
            <Volume2 size={20} />
            <span style={{ fontSize: "12px", letterSpacing: "0.15em", fontWeight: 500 }}>
              PLAY VOICE BRIEF
            </span>
          </button>
        </div>
      </motion.div>
    </>
  );
}
