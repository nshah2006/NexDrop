import { useState, useMemo } from "react";
import { AnimatePresence } from "motion/react";
import { BuildingMap } from "./BuildingMap";
import { FilterSidebar } from "./FilterSidebar";
import { BuildingDetails } from "./BuildingDetails";
import { mockBuildings, Building } from "./mockData";

export function Dashboard() {
  const [city, setCity] = useState<"Dallas" | "Austin" | "Fort Worth">("Dallas");
  const [industry, setIndustry] = useState<string>("All");
  const [filterRoofArea, setFilterRoofArea] = useState(false);
  const [filterCoolingTower, setFilterCoolingTower] = useState(false);
  const [selectedBuilding, setSelectedBuilding] = useState<Building | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const filteredBuildings = useMemo(() => {
    // Only show buildings if at least one filter is applied
    if (!filterRoofArea && !filterCoolingTower && industry === "All") {
      return [];
    }

    return mockBuildings
      .filter((building) => building.city === city)
      .filter((building) => industry === "All" || building.industry === industry)
      .filter((building) => !filterRoofArea || building.roofArea >= 100000)
      .filter((building) => !filterCoolingTower || building.hasCoolingTower)
      .sort((a, b) => b.viabilityScore - a.viabilityScore);
  }, [city, industry, filterRoofArea, filterCoolingTower]);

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
        onCityChange={setCity}
        industry={industry}
        onIndustryChange={setIndustry}
        filterRoofArea={filterRoofArea}
        onFilterRoofAreaChange={setFilterRoofArea}
        filterCoolingTower={filterCoolingTower}
        onFilterCoolingTowerChange={setFilterCoolingTower}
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
