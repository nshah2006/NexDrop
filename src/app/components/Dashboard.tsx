import { useCallback, useState, useMemo, useEffect } from "react";
import { AnimatePresence } from "motion/react";
import { BuildingMap } from "./BuildingMap";
import { FilterSidebar } from "./FilterSidebar";
import { BuildingDetails } from "./BuildingDetails";
import { Building } from "./mockData";
import { isBuildingCacheStale, readCachedBuildings, refreshSupabaseBuildings } from "./supabaseSeed";

const AUTO_REFRESH_INTERVAL_MS = 60 * 60 * 1000;

const normalizeIndustry = (value: string | null): string | null => {
  if (value === null) {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "null") {
    return null;
  }

  return trimmed;
};

const toDataErrorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof Error) {
    if (error.message.includes("(400)") || /\b400\b/.test(error.message)) {
      return "Please try using a private network.";
    }
    return error.message;
  }

  return fallback;
};

export function Dashboard() {
  const [city, setCity] = useState<string>("All");
  const [industry, setIndustry] = useState<string[]>(["All"]);
  const [filterCoolingTower, setFilterCoolingTower] = useState(false);
  const [selectedBuilding, setSelectedBuilding] = useState<Building | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [allBuildings, setAllBuildings] = useState<Building[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

  const handleRefreshData = useCallback(async () => {
    setIsRefreshing(true);
    setDataError(null);

    try {
      const freshPayload = await refreshSupabaseBuildings();
      setAllBuildings(freshPayload.buildings);
      setLastUpdatedAt(freshPayload.cachedAt);
    } catch (error) {
      setDataError(toDataErrorMessage(error, "Unable to refresh Supabase data."));
    } finally {
      setIsRefreshing(false);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const hydrateBuildings = async () => {
      const cached = readCachedBuildings();
      if (cached && isMounted) {
        setAllBuildings(cached.buildings);
        setLastUpdatedAt(cached.cachedAt);
        setIsLoading(false);
      }

      if (!cached || isBuildingCacheStale(cached.cachedAt)) {
        if (isMounted) {
          setIsRefreshing(true);
        }

        try {
          const freshPayload = await refreshSupabaseBuildings();
          if (!isMounted) {
            return;
          }

          setAllBuildings(freshPayload.buildings);
          setLastUpdatedAt(freshPayload.cachedAt);
          setDataError(null);
        } catch (error) {
          if (!isMounted) {
            return;
          }

          setDataError(toDataErrorMessage(error, "Unable to load Supabase data."));
        } finally {
          if (isMounted) {
            setIsRefreshing(false);
            setIsLoading(false);
          }
        }
      } else if (isMounted) {
        setIsLoading(false);
      }
    };

    void hydrateBuildings();

    return () => {
      isMounted = false;
    };
  }, []);

  const cityOptions = useMemo(() => {
    const uniqueCities = new Set<string>();
    allBuildings.forEach((building) => {
      uniqueCities.add(building.city ?? "null");
    });
    return Array.from(uniqueCities).sort((a, b) => a.localeCompare(b));
  }, [allBuildings]);

  const industryOptions = useMemo(() => {
    const uniqueIndustries = new Set<string>();
    allBuildings.forEach((building) => {
      const normalizedIndustry = normalizeIndustry(building.industry);
      if (normalizedIndustry !== null) {
        uniqueIndustries.add(normalizedIndustry);
      }
    });
    return Array.from(uniqueIndustries).sort((a, b) => a.localeCompare(b));
  }, [allBuildings]);

  useEffect(() => {
    if (city !== "All" && !cityOptions.includes(city)) {
      setCity("All");
    }
  }, [city, cityOptions]);

  useEffect(() => {
    setIndustry((currentSelection) => {
      if (currentSelection.includes("All")) {
        return currentSelection.length === 1 ? currentSelection : ["All"];
      }

      const validSelections = currentSelection.filter((option) => industryOptions.includes(option));
      if (validSelections.length === 0) {
        return ["All"];
      }

      if (
        validSelections.length === currentSelection.length
        && validSelections.every((value, index) => value === currentSelection[index])
      ) {
        return currentSelection;
      }

      return validSelections;
    });
  }, [industry, industryOptions]);

  const filteredBuildings = useMemo(() => {
    return allBuildings
      .filter((building) => city === "All" || (building.city ?? "null") === city)
      .filter((building) => {
        if (industry.includes("All")) {
          return true;
        }

        const normalizedIndustry = normalizeIndustry(building.industry);
        return normalizedIndustry !== null && industry.includes(normalizedIndustry);
      })
      .filter(
        (building) =>
          !filterCoolingTower
          || (typeof building.coolingTowerConfidence === "number"
            && Number.isFinite(building.coolingTowerConfidence)
            && building.coolingTowerConfidence > 1)
      )
      .sort((a, b) => {
        const viabilityA = a.viabilityScore ?? Number.NEGATIVE_INFINITY;
        const viabilityB = b.viabilityScore ?? Number.NEGATIVE_INFINITY;
        if (viabilityA !== viabilityB) {
          return viabilityB - viabilityA;
        }

        const confidenceA = a.confidenceScore ?? Number.NEGATIVE_INFINITY;
        const confidenceB = b.confidenceScore ?? Number.NEGATIVE_INFINITY;
        return confidenceB - confidenceA;
      });
  }, [allBuildings, city, industry, filterCoolingTower]);

  useEffect(() => {
    if (!selectedBuilding) {
      return;
    }

    const updatedBuilding = allBuildings.find((building) => building.id === selectedBuilding.id);
    if (!updatedBuilding) {
      setSelectedBuilding(null);
      setIsSidebarCollapsed(false);
      return;
    }

    if (updatedBuilding !== selectedBuilding) {
      setSelectedBuilding(updatedBuilding);
    }
  }, [allBuildings, selectedBuilding]);

  useEffect(() => {
    if (!selectedBuilding) {
      return;
    }

    if (!filteredBuildings.some((building) => building.id === selectedBuilding.id)) {
      setSelectedBuilding(null);
      setIsSidebarCollapsed(false);
    }
  }, [filteredBuildings, selectedBuilding]);

  const handleIndustrySelectionChange = (selectedValues: string[]) => {
    const deduped = Array.from(new Set(selectedValues));
    if (deduped.length === 0 || deduped.includes("All")) {
      setIndustry(["All"]);
      return;
    }

    setIndustry(deduped.filter((value) => value !== "All"));
  };

  const handleIndustrySelectionReset = () => {
    setIndustry(["All"]);
  };

  const handleBuildingSelect = (building: Building) => {
    setSelectedBuilding(building);
    setIsSidebarCollapsed(true);
  };

  const handleCloseDetails = () => {
    setSelectedBuilding(null);
    setIsSidebarCollapsed(false);
  };

  const handleSidebarToggle = () => {
    setIsSidebarCollapsed((current) => !current);
  };

  useEffect(() => {
    if (lastUpdatedAt === null) {
      return;
    }

    const timerId = window.setTimeout(() => {
      void handleRefreshData();
    }, AUTO_REFRESH_INTERVAL_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [lastUpdatedAt, handleRefreshData]);

  return (
    <div className="size-full flex bg-[#F4F4F4]">
      <FilterSidebar
        city={city}
        cityOptions={cityOptions}
        onCityChange={setCity}
        industry={industry}
        industryOptions={industryOptions}
        onIndustryChange={handleIndustrySelectionChange}
        onIndustryClearSelection={handleIndustrySelectionReset}
        filterCoolingTower={filterCoolingTower}
        onFilterCoolingTowerChange={setFilterCoolingTower}
        onRefreshData={handleRefreshData}
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        lastUpdatedAt={lastUpdatedAt}
        dataError={dataError}
        totalRecords={allBuildings.length}
        buildings={filteredBuildings}
        selectedBuilding={selectedBuilding}
        onBuildingSelect={handleBuildingSelect}
        collapsed={isSidebarCollapsed}
        onToggleCollapse={handleSidebarToggle}
      />

      <div className="flex-1 relative">
        <BuildingMap
          city={city}
          buildings={filteredBuildings}
          selectedBuilding={selectedBuilding}
          onBuildingClick={handleBuildingSelect}
        />
      </div>

      <AnimatePresence>
        {selectedBuilding && (
          <BuildingDetails key="building-details" building={selectedBuilding} onClose={handleCloseDetails} />
        )}
      </AnimatePresence>
    </div>
  );
}
