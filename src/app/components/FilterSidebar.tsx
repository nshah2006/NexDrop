import { useCallback, useEffect, useMemo, useRef, useState, type UIEvent } from "react";
import { motion } from "motion/react";
import { Building } from "./mockData";
import { User, Settings, Menu, LogOut, RefreshCcw, BookOpen } from "lucide-react";
import { useAuth0 } from "@auth0/auth0-react";
import { useNavigate } from "react-router-dom";

interface FilterSidebarProps {
  city: string;
  cityOptions: string[];
  onCityChange: (city: string) => void;
  industry: string[];
  industryOptions: string[];
  onIndustryChange: (industry: string[]) => void;
  filterCoolingTower: boolean;
  onFilterCoolingTowerChange: (value: boolean) => void;
  onRefreshData: () => void;
  isLoading: boolean;
  isRefreshing: boolean;
  lastUpdatedAt: number | null;
  dataError: string | null;
  totalRecords: number;
  buildings: Building[];
  selectedBuilding: Building | null;
  onBuildingSelect: (building: Building) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const NULL_TEXT = "null";
const LIST_BATCH_SIZE = 10;
const LIST_LOAD_AHEAD_PX = 240;

const displayValue = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined) {
    return NULL_TEXT;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : NULL_TEXT;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return NULL_TEXT;
};

const formatScore = (value: number | null): string => {
  if (value === null || !Number.isFinite(value)) {
    return NULL_TEXT;
  }
  return `${Math.round(value)}/100`;
};

const formatLastUpdated = (timestamp: number | null): string => {
  if (timestamp === null) {
    return NULL_TEXT;
  }

  return new Date(timestamp).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatOptionLabel = (value: string): string => {
  if (value === "null") {
    return "NULL";
  }
  return value.toUpperCase();
};

export function FilterSidebar({
  city,
  cityOptions,
  onCityChange,
  industry,
  industryOptions,
  onIndustryChange,
  filterCoolingTower,
  onFilterCoolingTowerChange,
  onRefreshData,
  isLoading,
  isRefreshing,
  lastUpdatedAt,
  dataError,
  totalRecords,
  buildings,
  selectedBuilding,
  onBuildingSelect,
  collapsed,
  onToggleCollapse,
}: FilterSidebarProps) {
  const { logout } = useAuth0();
  const navigate = useNavigate();
  const listContainerRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState<number>(LIST_BATCH_SIZE);

  const visibleBuildings = useMemo(
    () => buildings.slice(0, visibleCount),
    [buildings, visibleCount]
  );

  const loadNextBatch = useCallback(() => {
    setVisibleCount((currentVisibleCount) => {
      if (currentVisibleCount >= buildings.length) {
        return currentVisibleCount;
      }
      return Math.min(currentVisibleCount + LIST_BATCH_SIZE, buildings.length);
    });
  }, [buildings.length]);

  const handleListScroll = useCallback(
    (event: UIEvent<HTMLDivElement>) => {
      const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
      const remainingPixels = scrollHeight - scrollTop - clientHeight;
      if (remainingPixels <= LIST_LOAD_AHEAD_PX) {
        loadNextBatch();
      }
    },
    [loadNextBatch]
  );

  useEffect(() => {
    setVisibleCount(Math.min(LIST_BATCH_SIZE, buildings.length));

    if (listContainerRef.current) {
      listContainerRef.current.scrollTop = 0;
    }
  }, [buildings]);

  useEffect(() => {
    const container = listContainerRef.current;
    if (!container || visibleCount >= buildings.length) {
      return;
    }

    const remainingPixels = container.scrollHeight - container.scrollTop - container.clientHeight;
    if (remainingPixels <= LIST_LOAD_AHEAD_PX) {
      loadNextBatch();
    }
  }, [visibleCount, buildings.length, loadNextBatch]);

  const handleLogout = () => {
    logout({ logoutParams: { returnTo: window.location.origin } });
  };

  const handleOpenDocs = () => {
    navigate("/docs");
  };

  if (collapsed) {
    return (
      <motion.div
        initial={false}
        animate={{ width: 60 }}
        className="h-full bg-white border-r border-[#1A1A1A]/10 flex flex-col items-center py-6 gap-6"
      >
        <button
          className="p-2 rounded-md bg-[#1A1A1A] hover:bg-[#2A2A2A] transition-colors"
          onClick={onToggleCollapse}
          title="Expand Sidebar"
        >
          <Menu size={20} className="text-white" />
        </button>
        <div className="flex-1" />
        <button className="p-2 hover:bg-[#F4F4F4] transition-colors rounded-md" onClick={(event) => event.stopPropagation()}>
          <Settings size={20} className="text-[#1A1A1A]" />
        </button>
        <button
          className="p-2 hover:bg-[#F4F4F4] transition-colors rounded-md"
          onClick={(event) => {
            event.stopPropagation();
            onRefreshData();
          }}
          title="Refresh Data"
          disabled={isRefreshing}
        >
          <RefreshCcw size={20} className="text-[#1A1A1A]" />
        </button>
        <button
          className="p-2 hover:bg-[#F4F4F4] transition-colors rounded-md"
          onClick={(event) => {
            event.stopPropagation();
            handleOpenDocs();
          }}
          title="Open Documentation"
        >
          <BookOpen size={20} className="text-[#1A1A1A]" />
        </button>
        <button
          className="p-2 hover:bg-[#ffebee] transition-colors rounded-md mt-auto mb-2"
          onClick={(event) => {
            event.stopPropagation();
            handleLogout();
          }}
          title="Logout"
        >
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
          <button
            className="p-2 hover:bg-[#F4F4F4] transition-colors"
            onClick={onToggleCollapse}
            title="Collapse Sidebar"
          >
            <Menu size={20} className="text-[#1A1A1A]" />
          </button>
          <div className="flex gap-2">
            <button className="p-2 hover:bg-[#F4F4F4] transition-colors" onClick={handleOpenDocs} title="Open Documentation">
              <BookOpen size={20} className="text-[#1A1A1A]" />
            </button>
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
            <div className="relative">
              <select
                value={city}
                onChange={(event) => onCityChange(event.target.value)}
                className="w-full appearance-none bg-white border border-[#1A1A1A] py-2 pl-3 pr-8 rounded-none focus:outline-none focus:ring-1 focus:ring-[#1A1A1A] transition-all cursor-pointer text-[#1A1A1A]"
                style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }}
              >
                <option value="All">ALL CITIES</option>
                {cityOptions.map((option) => (
                  <option key={option} value={option}>
                    {formatOptionLabel(option)}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none border-l border-[#1A1A1A]">
                <svg className="w-4 h-4 text-[#1A1A1A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </div>
            </div>
          </div>

          <div className="pt-4">
            <div className="flex items-center justify-between mb-2">
              <label className="font-mono m-0" style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }}>
                INDUSTRY VERTICAL
              </label>
              {(industry.length > 0) && (
                <button
                  onClick={() => onIndustryChange([])}
                  className="font-mono text-[#1A1A1A]/60 hover:text-[#1A1A1A] transition-colors bg-[#F4F4F4] px-2 py-0.5 rounded-sm"
                  style={{ fontSize: "9px", letterSpacing: "0.1em", fontWeight: 500 }}
                  title="Clear selected options and autoselect all"
                >
                  CLEAR ALL
                </button>
              )}
            </div>
            <div className="relative mt-2 border border-[#1A1A1A] bg-white max-h-[160px] overflow-y-auto custom-scrollbar">
              <label className="flex items-center gap-2 px-3 py-1.5 cursor-pointer hover:bg-[#F4F4F4]">
                <div className="relative flex-shrink-0 mt-0.5">
                  <input
                    type="checkbox"
                    checked={industry.length === 0}
                    onChange={() => onIndustryChange([])}
                    className="peer sr-only"
                  />
                  <div className="w-4 h-4 border border-[#1A1A1A] peer-checked:bg-[#1A1A1A] transition-colors" />
                  <svg className="absolute top-0.5 left-0.5 w-3 h-3 text-[#F4F4F4] opacity-0 peer-checked:opacity-100 pointer-events-none" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="2,6 5,9 10,3" />
                  </svg>
                </div>
                <span className="font-bold flex-1 align-middle" style={{ fontSize: "11px" }}>
                  ALL INDUSTRIES
                </span>
              </label>
              {industryOptions.map((option) => (
                <label key={option} className="flex items-center gap-2 px-3 py-1.5 cursor-pointer hover:bg-[#F4F4F4]">
                  <div className="relative flex-shrink-0 mt-0.5">
                    <input
                      type="checkbox"
                      checked={industry.includes(option)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          onIndustryChange([...industry, option]);
                        } else {
                          onIndustryChange(industry.filter((i) => i !== option));
                        }
                      }}
                      className="peer sr-only"
                    />
                    <div className="w-4 h-4 border border-[#1A1A1A] peer-checked:bg-[#1A1A1A] transition-colors" />
                    <svg className="absolute top-0.5 left-0.5 w-3 h-3 text-[#F4F4F4] opacity-0 peer-checked:opacity-100 pointer-events-none" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="2,6 5,9 10,3" />
                    </svg>
                  </div>
                  <span className="flex-1 align-middle break-words" style={{ fontSize: "11px" }}>
                    {formatOptionLabel(option)}
                  </span>
                </label>
              ))}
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
                  checked={filterCoolingTower}
                  onChange={(event) => onFilterCoolingTowerChange(event.target.checked)}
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

          <div className="pt-4 border-t border-[#1A1A1A]/10">
            <div className="flex items-center justify-between mb-2">
              <label className="font-mono" style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }}>
                DATA SYNC
              </label>
              <button
                onClick={onRefreshData}
                disabled={isRefreshing}
                className="px-2 py-1 border border-[#1A1A1A] text-[#1A1A1A] hover:bg-[#F4F4F4] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                style={{ fontSize: "10px", letterSpacing: "0.08em", fontWeight: 500 }}
              >
                {isRefreshing ? "SYNCING" : "REFRESH"}
              </button>
            </div>
            <div style={{ fontSize: "11px", lineHeight: "1.5" }} className="text-[#6B6B6B]">
              Last update: {formatLastUpdated(lastUpdatedAt)}
            </div>
            <div style={{ fontSize: "11px", lineHeight: "1.5" }} className="text-[#6B6B6B]">
              Total records: {totalRecords}
            </div>
            {dataError && (
              <div style={{ fontSize: "11px", lineHeight: "1.5" }} className="text-[#d32f2f] mt-2">
                {dataError}
              </div>
            )}
          </div>
        </div>
      </div>

      <div ref={listContainerRef} onScroll={handleListScroll} className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-2">
          {isLoading && buildings.length === 0 ? (
            <div className="text-center py-12 px-6">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2 font-mono">
                LOADING DATA
              </div>
              <p style={{ fontSize: "13px", lineHeight: "1.6" }} className="text-[#6B6B6B]">
                Fetching building targets from Supabase
              </p>
            </div>
          ) : buildings.length === 0 ? (
            <div className="text-center py-12 px-6">
              <div style={{ fontSize: "11px", letterSpacing: "0.1em" }} className="text-[#6B6B6B] mb-2 font-mono">
                NO RESULTS FOUND
              </div>
              <p style={{ fontSize: "13px", lineHeight: "1.6" }} className="text-[#6B6B6B]">
                No buildings match the selected filters
              </p>
            </div>
          ) : (
            visibleBuildings.map((building) => (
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
                      {displayValue(building.name)}
                    </div>
                    <div style={{ fontSize: "10px", color: "#4CAF50", letterSpacing: "0.05em", fontWeight: 500 }} className="mb-1 font-mono">
                      {formatOptionLabel(displayValue(building.industry))}
                    </div>
                    <div style={{ fontSize: "11px" }} className="text-[#6B6B6B] font-mono">
                      {displayValue(building.address)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#1A1A1A]/10">
                  <span style={{ fontSize: "10px", letterSpacing: "0.05em" }} className="text-[#6B6B6B] font-mono">
                    VIABILITY SCORE
                  </span>
                  <span style={{ fontSize: "16px", fontWeight: 600 }} className="font-mono">
                    {formatScore(building.viabilityScore)}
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
