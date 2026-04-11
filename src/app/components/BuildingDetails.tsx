import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Building } from "./mockData";
import { X, Volume2, ChevronRight } from "lucide-react";
import { DetailedMetricPanel } from "./DetailedMetricPanel";

interface BuildingDetailsProps {
  building: Building | null;
  onClose: () => void;
}

export function BuildingDetails({ building, onClose }: BuildingDetailsProps) {
  const [detailedMetric, setDetailedMetric] = useState<"rainfall" | "roofArea" | "utilityRates" | "esgGoals" | null>(null);

  if (!building) return null;

  const handleVoiceClick = () => {
    // Placeholder for ElevenLabs integration
    alert(
      `Voice brief for ${building.name}:\n\n` +
        `This ${building.roofArea.toLocaleString()} sq ft facility in ${building.city} presents an exceptional opportunity. ` +
        `With ${building.rainfall} inches of annual rainfall and a viability score of ${building.viabilityScore}, ` +
        `this prospect aligns with their ESG commitment: ${building.esgGoals}`
    );
  };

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
                {building.name}
              </h2>
              <p style={{ fontSize: "12px" }} className="text-[#6B6B6B]">
                {building.address}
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
            <span style={{ fontSize: "11px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] font-mono">
              CONFIDENCE_SCORE
            </span>
            <span style={{ fontSize: "20px", fontWeight: 600 }} className="font-mono">
              {building.confidenceScore}%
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
                  <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] font-mono">
                    ANNUAL_RAINFALL
                  </div>
                  <ChevronRight size={14} className="text-[#6B6B6B] group-hover:text-[#1A1A1A] transition-colors" />
                </div>
                <div style={{ fontSize: "24px", fontWeight: 600 }} className="font-mono">
                  {building.rainfall}"
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  {building.city} average
                </div>
              </button>

              <button
                onClick={() => setDetailedMetric("roofArea")}
                className="p-4 border border-[#1A1A1A]/10 hover:border-[#1A1A1A] hover:bg-[#F4F4F4] transition-all text-left group"
              >
                <div className="flex items-start justify-between mb-2">
                  <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] font-mono">
                    ROOF_AREA
                  </div>
                  <ChevronRight size={14} className="text-[#6B6B6B] group-hover:text-[#1A1A1A] transition-colors" />
                </div>
                <div style={{ fontSize: "24px", fontWeight: 600 }} className="font-mono">
                  {(building.roofArea / 1000).toFixed(0)}K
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
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] font-mono">
                  UTILITY_RATES
                </div>
                <ChevronRight size={14} className="text-[#6B6B6B] group-hover:text-[#1A1A1A] transition-colors" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span style={{ fontSize: "13px" }}>Water</span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono">
                    ${building.waterRate}/1,000 gal
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ fontSize: "13px" }}>Sewer Discharge</span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono">
                    ${building.sewerRate}/1,000 gal
                  </span>
                </div>
              </div>
            </button>

            <button
              onClick={() => setDetailedMetric("esgGoals")}
              className="w-full p-4 border border-[#1A1A1A]/10 hover:border-[#1A1A1A] hover:bg-[#F4F4F4] transition-all text-left group"
            >
              <div className="flex items-start justify-between mb-2">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] font-mono">
                  ESG_LEED_GOALS
                </div>
                <ChevronRight size={14} className="text-[#6B6B6B] group-hover:text-[#1A1A1A] transition-colors" />
              </div>
              <p style={{ fontSize: "13px", lineHeight: "1.6" }}>
                {building.esgGoals}
              </p>
            </button>

            <div className="p-6 border border-[#1A1A1A] bg-[#F4F4F4]">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-4 font-mono">
                DATA_WIDGET
              </div>

              <div className="space-y-3 pt-3">
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }} className="text-[#6B6B6B]">
                    Company Name
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono">
                    {building.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }} className="text-[#6B6B6B]">
                    Location Area
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono">
                    {building.city}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }} className="text-[#6B6B6B]">
                    Est. Roof Area
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono">
                    {building.roofArea.toLocaleString()} sq ft
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ fontSize: "12px" }} className="text-[#6B6B6B]">
                    Climate / Weather
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 500 }} className="font-mono">
                    {building.rainfall}" Avg Rainfall
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 border border-[#1A1A1A] bg-[#E8F5E9]">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500, color: "#2E7D32" }} className="mb-2 font-mono flex items-center justify-between">
                <span>AI_INVESTMENT_ANALYSIS</span>
                <span className="bg-[#4CAF50] text-white px-2 py-0.5 rounded text-[9px]">MATCH</span>
              </div>
              <p style={{ fontSize: "13px", lineHeight: "1.6", color: "#1B5E20" }} className="mb-3">
                Based on the high viability score of <strong>{building.viabilityScore}</strong> and their explicit ESG goal: "{building.esgGoals}", this presents an optimal investment opportunity. Local utility rates (${building.waterRate} Water / ${building.sewerRate} Sewer) create high cost-saving leverage, resulting in rapid payback periods for capital expenditure.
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
