import { motion } from "motion/react";
import { Building } from "./mockData";
import { User, Settings, Menu, LogOut } from "lucide-react";
import { useAuth0 } from "@auth0/auth0-react";

interface FilterSidebarProps {
  city: "Dallas" | "Austin" | "Fort Worth";
  onCityChange: (city: "Dallas" | "Austin" | "Fort Worth") => void;
  industry: string;
  onIndustryChange: (industry: string) => void;
  filterRoofArea: boolean;
  onFilterRoofAreaChange: (value: boolean) => void;
  filterCoolingTower: boolean;
  onFilterCoolingTowerChange: (value: boolean) => void;
  buildings: Building[];
  selectedBuilding: Building | null;
  onBuildingSelect: (building: Building) => void;
  collapsed: boolean;
  onExpand: () => void;
}

export function FilterSidebar({
  city,
  onCityChange,
  industry,
  onIndustryChange,
  filterRoofArea,
  onFilterRoofAreaChange,
  filterCoolingTower,
  onFilterCoolingTowerChange,
  buildings,
  selectedBuilding,
  onBuildingSelect,
  collapsed,
  onExpand
}: FilterSidebarProps) {
  const { logout } = useAuth0();

  const handleLogout = () => {
    logout({ logoutParams: { returnTo: window.location.origin } });
  };

  if (collapsed) {
    return (
      <motion.div
        initial={false}
        animate={{ width: 60 }}
        className="h-full bg-white border-r border-[#1A1A1A]/10 flex flex-col items-center py-6 gap-6 cursor-pointer group"
        onClick={onExpand}
        title="Expand Sidebar"
      >
        <button className="p-2 rounded-md bg-[#1A1A1A] group-hover:bg-[#2A2A2A] transition-colors">
          <Menu size={20} className="text-white" />
        </button>
        <div className="flex-1" />
        <button className="p-2 hover:bg-[#F4F4F4] transition-colors rounded-md" onClick={(e) => e.stopPropagation()}>
          <User size={20} className="text-[#1A1A1A]" />
        </button>
        <button className="p-2 hover:bg-[#F4F4F4] transition-colors rounded-md" onClick={(e) => e.stopPropagation()}>
          <Settings size={20} className="text-[#1A1A1A]" />
        </button>
        <button className="p-2 hover:bg-[#ffebee] transition-colors rounded-md mt-auto mb-2" onClick={(e) => { e.stopPropagation(); handleLogout(); }} title="Logout">
          <LogOut size={20} className="text-[#d32f2f]" />
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={false}
      animate={{ width: 360 }}
      className="h-full bg-white border-r border-[#1A1A1A]/10 flex flex-col"
    >
      <div className="p-6 border-b border-[#1A1A1A]/10">
        <div className="flex items-center justify-between mb-6">
          <button className="p-2 hover:bg-[#F4F4F4] transition-colors">
            <User size={20} className="text-[#1A1A1A]" />
          </button>
          <div className="flex gap-2">
            <button className="p-2 hover:bg-[#F4F4F4] transition-colors">
              <Settings size={20} className="text-[#1A1A1A]" />
            </button>
            <button className="p-2 hover:bg-[#ffebee] transition-colors" onClick={handleLogout} title="Logout">
              <LogOut size={20} className="text-[#d32f2f]" />
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block mb-2 font-mono" style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }}>
              REGION
            </label>
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <button
                  onClick={() => onCityChange("Dallas")}
                  className={`flex-1 py-1.5 border border-[#1A1A1A] transition-colors ${
                    city === "Dallas" ? "bg-[#1A1A1A] text-[#F4F4F4]" : "bg-white text-[#1A1A1A] hover:bg-[#F4F4F4]"
                  }`}
                  style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }}
                >
                  DALLAS
                </button>
                <button
                  onClick={() => onCityChange("Austin")}
                  className={`flex-1 py-1.5 border border-[#1A1A1A] transition-colors ${
                    city === "Austin" ? "bg-[#1A1A1A] text-[#F4F4F4]" : "bg-white text-[#1A1A1A] hover:bg-[#F4F4F4]"
                  }`}
                  style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }}
                >
                  AUSTIN
                </button>
              </div>
              <button
                onClick={() => onCityChange("Fort Worth")}
                className={`w-full py-1.5 border border-[#1A1A1A] transition-colors ${
                  city === "Fort Worth" ? "bg-[#1A1A1A] text-[#F4F4F4]" : "bg-white text-[#1A1A1A] hover:bg-[#F4F4F4]"
                }`}
                style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }}
              >
                FORT WORTH
              </button>
            </div>
          </div>

          <div className="pt-4">
            <label className="block mb-2 font-mono" style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }}>
              INDUSTRY VERTICAL
            </label>
            <div className="relative">
              <select
                value={industry}
                onChange={(e) => onIndustryChange(e.target.value)}
                className="w-full appearance-none bg-white border border-[#1A1A1A] py-2 pl-3 pr-8 rounded-none focus:outline-none focus:ring-1 focus:ring-[#1A1A1A] transition-all cursor-pointer text-[#1A1A1A]"
                style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }}
              >
                <option value="All">ALL INDUSTRIES</option>
                <option value="Technology">TECHNOLOGY</option>
                <option value="Manufacturing">MANUFACTURING</option>
                <option value="Commercial">COMMERCIAL</option>
                <option value="Public Facility">PUBLIC FACILITY</option>
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none border-l border-[#1A1A1A]">
                <svg className="w-4 h-4 text-[#1A1A1A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-4">
            <label className="block mb-2 font-mono" style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }}>
              FILTERS
            </label>

            <label className="flex items-center gap-3 cursor-pointer group">
              <div className="relative">
                <input
                  type="checkbox"
                  checked={filterRoofArea}
                  onChange={(e) => onFilterRoofAreaChange(e.target.checked)}
                  className="peer sr-only"
                />
                <div className="w-5 h-5 border border-[#1A1A1A] peer-checked:bg-[#1A1A1A] transition-colors" />
                <svg
                  className="absolute top-1 left-1 w-3 h-3 text-[#F4F4F4] opacity-0 peer-checked:opacity-100 pointer-events-none"
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <polyline points="2,6 5,9 10,3" />
                </svg>
              </div>
              <span style={{ fontSize: "13px" }}>Roof Area &gt; 100,000 sq ft</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer group">
              <div className="relative">
                <input
                  type="checkbox"
                  checked={filterCoolingTower}
                  onChange={(e) => onFilterCoolingTowerChange(e.target.checked)}
                  className="peer sr-only"
                />
                <div className="w-5 h-5 border border-[#1A1A1A] peer-checked:bg-[#1A1A1A] transition-colors" />
                <svg
                  className="absolute top-1 left-1 w-3 h-3 text-[#F4F4F4] opacity-0 peer-checked:opacity-100 pointer-events-none"
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <polyline points="2,6 5,9 10,3" />
                </svg>
              </div>
              <span style={{ fontSize: "13px" }}>Cooling Tower Detected</span>
            </label>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-2">
          {!filterRoofArea && !filterCoolingTower && industry === "All" ? (
            <div className="text-center py-12 px-6">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2 font-mono">
                NO_FILTERS_APPLIED
              </div>
              <p style={{ fontSize: "13px", lineHeight: "1.6" }} className="text-[#6B6B6B]">
                Apply filters to view prospecting targets
              </p>
            </div>
          ) : buildings.length === 0 ? (
            <div className="text-center py-12 px-6">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2 font-mono">
                NO_RESULTS_FOUND
              </div>
              <p style={{ fontSize: "13px", lineHeight: "1.6" }} className="text-[#6B6B6B]">
                No buildings match the selected filters
              </p>
            </div>
          ) : (
            buildings.map((building) => (
              <button
                key={building.id}
                onClick={() => onBuildingSelect(building)}
                className={`w-full text-left p-4 border transition-colors ${
                  selectedBuilding?.id === building.id
                    ? "border-[#1A1A1A] bg-[#F4F4F4]"
                    : "border-[#1A1A1A]/10 bg-white hover:border-[#1A1A1A]/30"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div style={{ fontSize: "13px", fontWeight: 500 }} className="mb-0.5">
                      {building.name}
                    </div>
                    <div style={{ fontSize: "10px", color: "#4CAF50", letterSpacing: "0.05em", fontWeight: 500 }} className="mb-1 font-mono">
                      {building.industry.toUpperCase()}
                    </div>
                    <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] font-mono">
                      {building.address}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#1A1A1A]/10">
                  <span style={{ fontSize: "10px", letterSpacing: "0.05em" }} className="text-[#6B6B6B] font-mono">
                    VIABILITY_SCORE
                  </span>
                  <span style={{ fontSize: "16px", fontWeight: 600 }} className="font-mono">
                    {building.viabilityScore}/100
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </motion.div>
  );
}
