import { motion, AnimatePresence } from "motion/react";
import { X, TrendingUp, Droplets, Building2, Leaf, DollarSign } from "lucide-react";
import { Building } from "./mockData";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface DetailedMetricPanelProps {
  building: Building;
  metricType: "rainfall" | "roofArea" | "utilityRates" | "esgGoals" | null;
  onClose: () => void;
}

export function DetailedMetricPanel({ building, metricType, onClose }: DetailedMetricPanelProps) {
  if (!metricType) return null;

  const rainfallProjectionData = [
    { year: "2024", actual: building.rainfall, low: building.rainfall - 2, high: building.rainfall + 2 },
    { year: "2025", actual: building.rainfall + 0.5, low: building.rainfall - 1.5, high: building.rainfall + 2.5 },
    { year: "2026", actual: building.rainfall + 1, low: building.rainfall - 1, high: building.rainfall + 3 },
    { year: "2027", actual: building.rainfall + 1.5, low: building.rainfall - 0.5, high: building.rainfall + 3.5 },
    { year: "2028", actual: building.rainfall + 2, low: building.rainfall, high: building.rainfall + 4 },
  ];

  const utilityRateHistoryData = [
    { year: "2020", water: building.waterRate - 0.8, sewer: building.sewerRate - 1.2 },
    { year: "2021", water: building.waterRate - 0.6, sewer: building.sewerRate - 0.9 },
    { year: "2022", water: building.waterRate - 0.4, sewer: building.sewerRate - 0.6 },
    { year: "2023", water: building.waterRate - 0.2, sewer: building.sewerRate - 0.3 },
    { year: "2024", water: building.waterRate, sewer: building.sewerRate },
    { year: "2025", water: building.waterRate + 0.3, sewer: building.sewerRate + 0.4 },
    { year: "2026", water: building.waterRate + 0.6, sewer: building.sewerRate + 0.8 },
  ];

  const roiByRainfallData = [
    { rainfall: building.rainfall - 5, roi: 1.8, savings: 28000 },
    { rainfall: building.rainfall - 3, roi: 2.2, savings: 35000 },
    { rainfall: building.rainfall, roi: 2.6, savings: 42000 },
    { rainfall: building.rainfall + 3, roi: 3.1, savings: 51000 },
    { rainfall: building.rainfall + 5, roi: 3.5, savings: 58000 },
  ];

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
                  5-year precipitation forecast with confidence intervals based on NOAA climate models
                </p>
              </div>
            </div>

            <div className="p-6 border border-[#1A1A1A]/10 bg-[#F4F4F4]">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-4">
                RAINFALL PROJECTION MODEL
              </div>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={rainfallProjectionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1A1A1A20" />
                  <XAxis dataKey="year" style={{ fontSize: "11px" }} stroke="#1A1A1A" />
                  <YAxis style={{ fontSize: "11px" }} stroke="#1A1A1A" label={{ value: 'Inches/Year', angle: -90, position: 'insideLeft', style: { fontSize: '11px' } }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #1A1A1A', fontSize: '12px' }}
                  />
                  <Line type="monotone" dataKey="high" stroke="#6B6B6B" strokeWidth={1} strokeDasharray="5 5" dot={false} />
                  <Line type="monotone" dataKey="actual" stroke="#1A1A1A" strokeWidth={2} />
                  <Line type="monotone" dataKey="low" stroke="#6B6B6B" strokeWidth={1} strokeDasharray="5 5" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="p-6 border border-[#1A1A1A]/10 bg-[#F4F4F4]">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-4">
                ROI SENSITIVITY TO RAINFALL
              </div>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={roiByRainfallData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1A1A1A20" />
                  <XAxis dataKey="rainfall" style={{ fontSize: "11px" }} stroke="#1A1A1A" label={{ value: 'Rainfall (inches/year)', position: 'insideBottom', offset: -5, style: { fontSize: '11px' } }} />
                  <YAxis style={{ fontSize: "11px" }} stroke="#1A1A1A" label={{ value: 'ROI Multiple', angle: -90, position: 'insideLeft', style: { fontSize: '11px' } }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #1A1A1A', fontSize: '12px' }}
                  />
                  <Bar dataKey="roi" fill="#1A1A1A" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  BEST CASE
                </div>
                <div style={{ fontSize: "18px", fontWeight: 600 }} className="font-mono">
                  {building.rainfall + 5}"
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  ROI: 3.5x
                </div>
              </div>
              <div className="p-4 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  EXPECTED
                </div>
                <div style={{ fontSize: "18px", fontWeight: 600 }} className="font-mono">
                  {building.rainfall}"
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  ROI: 2.6x
                </div>
              </div>
              <div className="p-4 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  WORST CASE
                </div>
                <div style={{ fontSize: "18px", fontWeight: 600 }} className="font-mono">
                  {building.rainfall - 5}"
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  ROI: 1.8x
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
                  Satellite imagery analysis and catchment capacity assessment
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-5 border border-[#1A1A1A]/10 bg-[#F4F4F4]">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  TOTAL ROOF AREA
                </div>
                <div style={{ fontSize: "32px", fontWeight: 600 }} className="font-mono">
                  {building.roofArea.toLocaleString()}
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  sq ft verified via satellite
                </div>
              </div>
              <div className="p-5 border border-[#1A1A1A]/10 bg-[#F4F4F4]">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  USABLE CATCHMENT
                </div>
                <div style={{ fontSize: "32px", fontWeight: 600 }} className="font-mono">
                  {(building.roofArea * 0.85).toLocaleString()}
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  sq ft (85% efficiency)
                </div>
              </div>
            </div>

            <div className="p-6 border border-[#1A1A1A]/10">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-4">
                COLLECTION CAPACITY BREAKDOWN
              </div>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between mb-2">
                    <span style={{ fontSize: "12px" }}>Primary Collection Zone</span>
                    <span style={{ fontSize: "12px", fontWeight: 500 }} className="font-mono">
                      {(building.roofArea * 0.65).toLocaleString()} sq ft
                    </span>
                  </div>
                  <div className="h-2 bg-[#E8E8E8]">
                    <div className="h-full bg-[#1A1A1A]" style={{ width: "65%" }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-2">
                    <span style={{ fontSize: "12px" }}>Secondary Collection Zone</span>
                    <span style={{ fontSize: "12px", fontWeight: 500 }} className="font-mono">
                      {(building.roofArea * 0.20).toLocaleString()} sq ft
                    </span>
                  </div>
                  <div className="h-2 bg-[#E8E8E8]">
                    <div className="h-full bg-[#4A4A4A]" style={{ width: "20%" }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-2">
                    <span style={{ fontSize: "12px" }}>Non-Viable Area</span>
                    <span style={{ fontSize: "12px", fontWeight: 500 }} className="font-mono">
                      {(building.roofArea * 0.15).toLocaleString()} sq ft
                    </span>
                  </div>
                  <div className="h-2 bg-[#E8E8E8]">
                    <div className="h-full bg-[#ABABAB]" style={{ width: "15%" }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  ANNUAL POTENTIAL
                </div>
                <div style={{ fontSize: "18px", fontWeight: 600 }} className="font-mono">
                  {((building.roofArea * building.rainfall * 0.623) / 1000).toFixed(0)}K
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  gallons/year
                </div>
              </div>
              <div className="p-4 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  ROOF MATERIAL
                </div>
                <div style={{ fontSize: "14px", fontWeight: 600 }}>
                  TPO Membrane
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  High efficiency
                </div>
              </div>
              <div className="p-4 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  SLOPE ANALYSIS
                </div>
                <div style={{ fontSize: "14px", fontWeight: 600 }}>
                  1.5° Average
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  Optimal drainage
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
                  Historical trends and projected cost increases for water and sewer services
                </p>
              </div>
            </div>

            <div className="p-6 border border-[#1A1A1A]/10 bg-[#F4F4F4]">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-4">
                HISTORICAL RATE TRENDS
              </div>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={utilityRateHistoryData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1A1A1A20" />
                  <XAxis dataKey="year" style={{ fontSize: "11px" }} stroke="#1A1A1A" />
                  <YAxis style={{ fontSize: "11px" }} stroke="#1A1A1A" label={{ value: '$/1000 gal', angle: -90, position: 'insideLeft', style: { fontSize: '11px' } }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #1A1A1A', fontSize: '12px' }}
                  />
                  <Line type="monotone" dataKey="water" stroke="#1A1A1A" strokeWidth={2} name="Water" />
                  <Line type="monotone" dataKey="sewer" stroke="#4A4A4A" strokeWidth={2} name="Sewer" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-5 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  CURRENT WATER RATE
                </div>
                <div style={{ fontSize: "28px", fontWeight: 600 }} className="font-mono">
                  ${building.waterRate}
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  per 1,000 gallons
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <TrendingUp size={14} className="text-[#1A1A1A]" />
                  <span style={{ fontSize: "11px", fontWeight: 500 }}>
                    +6.2% annual increase
                  </span>
                </div>
              </div>
              <div className="p-5 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  CURRENT SEWER RATE
                </div>
                <div style={{ fontSize: "28px", fontWeight: 600 }} className="font-mono">
                  ${building.sewerRate}
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  per 1,000 gallons
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <TrendingUp size={14} className="text-[#1A1A1A]" />
                  <span style={{ fontSize: "11px", fontWeight: 500 }}>
                    +7.8% annual increase
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 border border-[#1A1A1A]/10 bg-[#F4F4F4]">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-4">
                5-YEAR COST PROJECTION
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span style={{ fontSize: "12px" }}>2024 Combined Rate</span>
                  <span style={{ fontSize: "14px", fontWeight: 600 }} className="font-mono">
                    ${(building.waterRate + building.sewerRate).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span style={{ fontSize: "12px" }}>2026 Projected Rate</span>
                  <span style={{ fontSize: "14px", fontWeight: 600 }} className="font-mono">
                    ${((building.waterRate + building.sewerRate) * 1.14).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-3 border-t border-[#1A1A1A]/20">
                  <span style={{ fontSize: "13px", fontWeight: 500 }}>2028 Projected Rate</span>
                  <span style={{ fontSize: "16px", fontWeight: 600 }} className="font-mono">
                    ${((building.waterRate + building.sewerRate) * 1.30).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 border border-[#1A1A1A] bg-white">
              <p style={{ fontSize: "12px", lineHeight: "1.6" }}>
                <span className="font-medium">Investment Protection:</span> With utility rates increasing
                at 6-8% annually, rainwater harvesting systems provide a hedge against rising municipal
                water costs. Current ROI calculations become increasingly conservative as rates climb.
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
                  Corporate environmental commitments and alignment with rainwater harvesting solutions
                </p>
              </div>
            </div>

            <div className="p-5 border border-[#1A1A1A]/10 bg-[#F4F4F4]">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-3">
                STATED ESG COMMITMENTS
              </div>
              <p style={{ fontSize: "14px", lineHeight: "1.8" }}>
                {building.esgGoals}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-5 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-3">
                  LEED STATUS
                </div>
                <div style={{ fontSize: "16px", fontWeight: 600 }} className="mb-2">
                  {building.viabilityScore > 90 ? "Platinum Track" : "Gold Certified"}
                </div>
                <div style={{ fontSize: "12px", lineHeight: "1.6" }} className="text-[#6B6B6B]">
                  Water efficiency credits available through rainwater system
                </div>
              </div>
              <div className="p-5 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-3">
                  REPORTING FRAMEWORK
                </div>
                <div style={{ fontSize: "16px", fontWeight: 600 }} className="mb-2">
                  GRI Standards
                </div>
                <div style={{ fontSize: "12px", lineHeight: "1.6" }} className="text-[#6B6B6B]">
                  Water stewardship metrics publicly disclosed annually
                </div>
              </div>
            </div>

            <div className="p-6 border border-[#1A1A1A]/10">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-4">
                STRATEGIC ALIGNMENT ASSESSMENT
              </div>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between mb-2">
                    <span style={{ fontSize: "13px", fontWeight: 500 }}>Water Reduction Targets</span>
                    <span style={{ fontSize: "13px" }} className="font-mono">95% Match</span>
                  </div>
                  <div className="h-2 bg-[#E8E8E8]">
                    <div className="h-full bg-[#1A1A1A]" style={{ width: "95%" }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-2">
                    <span style={{ fontSize: "13px", fontWeight: 500 }}>Carbon Neutrality Goals</span>
                    <span style={{ fontSize: "13px" }} className="font-mono">78% Match</span>
                  </div>
                  <div className="h-2 bg-[#E8E8E8]">
                    <div className="h-full bg-[#1A1A1A]" style={{ width: "78%" }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-2">
                    <span style={{ fontSize: "13px", fontWeight: 500 }}>Circular Economy Principles</span>
                    <span style={{ fontSize: "13px" }} className="font-mono">88% Match</span>
                  </div>
                  <div className="h-2 bg-[#E8E8E8]">
                    <div className="h-full bg-[#1A1A1A]" style={{ width: "88%" }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  TIMELINE URGENCY
                </div>
                <div style={{ fontSize: "18px", fontWeight: 600 }}>
                  {building.esgGoals.includes("2025") ? "High" : building.esgGoals.includes("2027") ? "Medium" : "Moderate"}
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  Target proximity
                </div>
              </div>
              <div className="p-4 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  PUBLIC DISCLOSURE
                </div>
                <div style={{ fontSize: "18px", fontWeight: 600 }}>
                  Annual
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  Sustainability report
                </div>
              </div>
              <div className="p-4 border border-[#1A1A1A]/10">
                <div style={{ fontSize: "10px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2">
                  STAKEHOLDER PRESSURE
                </div>
                <div style={{ fontSize: "18px", fontWeight: 600 }}>
                  {building.viabilityScore > 90 ? "High" : "Medium"}
                </div>
                <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] mt-1">
                  Investor scrutiny
                </div>
              </div>
            </div>

            <div className="p-4 border border-[#1A1A1A] bg-white">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="mb-2">
                MESSAGING STRATEGY
              </div>
              <p style={{ fontSize: "12px", lineHeight: "1.6" }}>
                Position rainwater harvesting as a measurable, quantifiable action toward stated water
                stewardship goals. Emphasize tangible metrics for ESG reporting: gallons conserved,
                municipal load reduction, and alignment with circular economy principles. System delivers
                both immediate operational savings and long-term sustainability credibility.
              </p>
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
          onClick={(e) => e.stopPropagation()}
          className="bg-white border border-[#1A1A1A] max-w-4xl w-full max-h-[85vh] overflow-hidden flex flex-col"
        >
          <div className="p-6 border-b border-[#1A1A1A]/10 flex items-center justify-between">
            <div>
              <div style={{ fontSize: "11px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-1 font-mono">
                DETAILED_ANALYSIS
              </div>
              <div style={{ fontSize: "16px", fontWeight: 600 }}>
                {building.name}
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
