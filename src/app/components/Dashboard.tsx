import { useState, useMemo, useEffect } from "react";
import { AnimatePresence } from "motion/react";
import { BuildingMap } from "./BuildingMap";
import { FilterSidebar } from "./FilterSidebar";
import { BuildingDetails } from "./BuildingDetails";
import { Building } from "./mockData";
import { isBuildingCacheStale, readCachedBuildings, refreshSupabaseBuildings } from "./supabaseSeed";

export function Dashboard() {
  const [city, setCity] = useState<string>("All");
  const [industry, setIndustry] = useState<string>("All");
  const [filterRoofArea, setFilterRoofArea] = useState(false);
  const [filterCoolingTower, setFilterCoolingTower] = useState(false);
  const [selectedBuilding, setSelectedBuilding] = useState<Building | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [allBuildings, setAllBuildings] = useState<Building[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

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

          setDataError(error instanceof Error ? error.message : "Unable to load Supabase data.");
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
      uniqueIndustries.add(building.industry ?? "null");
    });
    return Array.from(uniqueIndustries).sort((a, b) => a.localeCompare(b));
  }, [allBuildings]);

  useEffect(() => {
    if (city !== "All" && !cityOptions.includes(city)) {
      setCity("All");
    }
  }, [city, cityOptions]);

  useEffect(() => {
    if (industry !== "All" && !industryOptions.includes(industry)) {
      setIndustry("All");
    }
  }, [industry, industryOptions]);

  const filteredBuildings = useMemo(() => {
    return allBuildings
      .filter((building) => city === "All" || (building.city ?? "null") === city)
      .filter((building) => industry === "All" || (building.industry ?? "null") === industry)
      .filter((building) => !filterRoofArea || (building.roofArea ?? Number.NEGATIVE_INFINITY) >= 100000)
      .filter((building) => !filterCoolingTower || (building.hasCoolingTower !== null && building.hasCoolingTower > 0))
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
  }, [allBuildings, city, industry, filterRoofArea, filterCoolingTower]);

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

  const handleRefreshData = async () => {
    setIsRefreshing(true);
    setDataError(null);

    try {
      const freshPayload = await refreshSupabaseBuildings();
      setAllBuildings(freshPayload.buildings);
      setLastUpdatedAt(freshPayload.cachedAt);
    } catch (error) {
      setDataError(error instanceof Error ? error.message : "Unable to refresh Supabase data.");
    } finally {
      setIsRefreshing(false);
      setIsLoading(false);
    }
  };

  const handleBuildingSelect = (building: Building) => {
    setSelectedBuilding(building);
    setIsSidebarCollapsed(true);
  };

  const handleCloseDetails = () => {
    setSelectedBuilding(null);
    setIsSidebarCollapsed(false);
  };

  const handleSidebarExpand = () => {
    setIsSidebarCollapsed(false);
  };

  return (
    <div className="size-full flex bg-[#F4F4F4]">
      <FilterSidebar
        city={city}
        cityOptions={cityOptions}
        onCityChange={setCity}
        industry={industry}
        industryOptions={industryOptions}
        onIndustryChange={setIndustry}
        filterRoofArea={filterRoofArea}
        onFilterRoofAreaChange={setFilterRoofArea}
        filterCoolingTower={filterCoolingTower}
        onFilterCoolingTowerChange={setFilterCoolingTower}
        onRefreshData={handleRefreshData}
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        lastUpdatedAt={lastUpdatedAt}
        dataError={dataError}
        buildings={filteredBuildings}
        selectedBuilding={selectedBuilding}
        onBuildingSelect={handleBuildingSelect}
        collapsed={isSidebarCollapsed}
        onExpand={handleSidebarExpand}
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
