import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Building } from "./mockData";

interface BuildingMapProps {
  city: string;
  buildings: Building[];
  selectedBuilding: Building | null;
  onBuildingClick: (building: Building) => void;
}

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || "YOUR_MAPBOX_TOKEN_HERE";

const cityCoordinates: Record<string, { lng: number; lat: number; zoom: number }> = {
  All: { lng: -97.2137419, lat: 31.5911866, zoom: 8 },
  Dallas: { lng: -96.797, lat: 32.776, zoom: 11 },
  Austin: { lng: -97.743, lat: 30.267, zoom: 11 },
  "Fort Worth": { lng: -97.3308, lat: 32.7254, zoom: 11 },
};

const getBuildingCoordinates = (building: Building): [number, number] | null => {
  if (typeof building.lng !== "number" || !Number.isFinite(building.lng)) {
    return null;
  }
  if (typeof building.lat !== "number" || !Number.isFinite(building.lat)) {
    return null;
  }
  return [building.lng, building.lat];
};

const getCityCamera = (city: string): { lng: number; lat: number; zoom: number } =>
  cityCoordinates[city] ?? cityCoordinates.All;

export function BuildingMap({ city, buildings, selectedBuilding, onBuildingClick }: BuildingMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<mapboxgl.Marker[]>([]);
  const [mapError, setMapError] = useState(false);

  const handleZoomIn = () => {
    map.current?.zoomIn({ duration: 250 });
  };

  const handleZoomOut = () => {
    map.current?.zoomOut({ duration: 250 });
  };

  useEffect(() => {
    if (!mapContainer.current) {
      return;
    }

    const container = mapContainer.current;
    const resizeMap = () => {
      map.current?.resize();
    };

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(() => {
        resizeMap();
      });
      observer.observe(container);

      return () => {
        observer.disconnect();
      };
    }

    window.addEventListener("resize", resizeMap);
    return () => {
      window.removeEventListener("resize", resizeMap);
    };
  }, []);

  useEffect(() => {
    if (!mapContainer.current) {
      return;
    }

    if (!MAPBOX_TOKEN || MAPBOX_TOKEN === "YOUR_MAPBOX_TOKEN_HERE") {
      setMapError(true);
      return;
    }

    mapboxgl.accessToken = MAPBOX_TOKEN;

    if (!map.current) {
      try {
        const initialCamera = getCityCamera(city);
        map.current = new mapboxgl.Map({
          container: mapContainer.current,
          style: "mapbox://styles/mapbox/satellite-streets-v12",
          center: [initialCamera.lng, initialCamera.lat],
          zoom: initialCamera.zoom,
        });

        map.current.on("load", () => {
          const layers = map.current?.getStyle()?.layers || [];
          layers.forEach((layer: any) => {
            if (layer.type === "symbol" && layer.id.includes("label")) {
              map.current?.setLayoutProperty(layer.id, "visibility", "none");
            }
          });

          if (!map.current?.getSource("highlighted-building")) {
            map.current?.addSource("highlighted-building", {
              type: "geojson",
              data: {
                type: "FeatureCollection",
                features: [],
              },
            });

            map.current?.addLayer({
              id: "highlighted-building-fill",
              type: "fill",
              source: "highlighted-building",
              paint: {
                "fill-color": "#4CAF50",
                "fill-opacity": 0.3,
              },
            });

            map.current?.addLayer({
              id: "highlighted-building-line",
              type: "line",
              source: "highlighted-building",
              paint: {
                "line-color": "#4CAF50",
                "line-width": 3,
              },
            });
          }
        });

        map.current.on("error", () => {
          setMapError(true);
        });
      } catch {
        setMapError(true);
      }
    }

    return () => {
      markers.current.forEach((marker: mapboxgl.Marker) => marker.remove());
      markers.current = [];
    };
  }, []);

  useEffect(() => {
    if (!map.current) {
      return;
    }

    const source = map.current.getSource("highlighted-building") as mapboxgl.GeoJSONSource;
    const selectedCoordinates = selectedBuilding ? getBuildingCoordinates(selectedBuilding) : null;

    if (selectedBuilding && selectedCoordinates) {
      map.current.flyTo({
        center: selectedCoordinates,
        zoom: 17.5,
        pitch: 0,
        bearing: 0,
        offset: [-110, 0],
        duration: 2000,
        essential: true,
      });

      const highlightFeature = () => {
        if (!map.current || !selectedCoordinates) {
          return;
        }

        try {
          const point = map.current.project(selectedCoordinates);
          const features = map.current.queryRenderedFeatures(point);
          const buildingFeature = features.find((feature) => feature.sourceLayer === "building");

          if (source) {
            if (buildingFeature) {
              source.setData(buildingFeature as any);
            } else {
              source.setData({ type: "FeatureCollection", features: [] });
            }
          }
        } catch {
          if (source) {
            source.setData({ type: "FeatureCollection", features: [] });
          }
        }
      };

      map.current.once("moveend", highlightFeature);
      return () => {
        map.current?.off("moveend", highlightFeature);
      };
    }

    if (source) {
      source.setData({ type: "FeatureCollection", features: [] });
    }

    const fallbackCamera = getCityCamera(city);
    map.current.flyTo({
      center: [fallbackCamera.lng, fallbackCamera.lat],
      zoom: fallbackCamera.zoom,
      pitch: 0,
      bearing: 0,
      duration: 1500,
    });
  }, [city, selectedBuilding]);

  useEffect(() => {
    if (!map.current) {
      return;
    }

    markers.current.forEach((marker: mapboxgl.Marker) => marker.remove());
    markers.current = [];

    buildings.forEach((building) => {
      const coords = getBuildingCoordinates(building);
      if (!coords) {
        return;
      }

      const container = document.createElement("div");
      container.style.width = "14px";
      container.style.height = "14px";
      container.style.display = "flex";
      container.style.alignItems = "center";
      container.style.justifyContent = "center";

      const markerElement = document.createElement("div");
      markerElement.className = "building-marker";
      markerElement.style.width = "100%";
      markerElement.style.height = "100%";

      const viabilityColor =
        typeof building.viabilityScore === "number" && Number.isFinite(building.viabilityScore)
          ? building.viabilityScore >= 90
            ? "#4CAF50"
            : "#F44336"
          : "#6B6B6B";

      markerElement.style.backgroundColor = selectedBuilding?.id === building.id ? "#FFFFFF" : viabilityColor;
      markerElement.style.border = "2px solid #FFFFFF";
      if (selectedBuilding?.id === building.id) {
        markerElement.style.border = `2px solid ${viabilityColor}`;
      }

      markerElement.style.borderRadius = "50%";
      markerElement.style.cursor = "pointer";
      markerElement.style.transition = "transform 0.2s ease-out, background-color 0.2s";
      markerElement.style.boxShadow = "0 2px 4px rgba(0,0,0,0.3)";

      container.appendChild(markerElement);

      container.addEventListener("mouseenter", () => {
        markerElement.style.transform = "scale(1.5)";
        container.style.zIndex = "10";
      });

      container.addEventListener("mouseleave", () => {
        markerElement.style.transform = "scale(1)";
        container.style.zIndex = "1";
      });

      container.addEventListener("click", () => {
        onBuildingClick(building);
      });

      const marker = new mapboxgl.Marker(container).setLngLat(coords).addTo(map.current!);
      markers.current.push(marker);
    });
  }, [buildings, selectedBuilding, onBuildingClick]);

  if (mapError) {
    return (
      <div className="w-full h-full bg-[#E8E8E8] relative overflow-hidden">
        <svg className="w-full h-full opacity-20" viewBox="0 0 1000 1000">
          <defs>
            <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
              <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#1A1A1A" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="1000" height="1000" fill="url(#grid)" />
          <path
            d="M 100 200 Q 200 150 300 200 T 500 200 Q 600 250 700 200 L 800 300 Q 750 400 700 500 L 600 600 Q 500 650 400 600 L 300 500 Q 200 450 100 500 Z"
            fill="#F4F4F4"
            stroke="#1A1A1A"
            strokeWidth="1"
          />
          <path
            d="M 400 100 L 450 150 L 500 120 L 550 170 L 600 140"
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="2"
          />
        </svg>

        <div className="absolute inset-0">
          {buildings.map((building, index) => {
            const x = 20 + (index % 4) * 20 + Math.random() * 10;
            const y = 20 + Math.floor(index / 4) * 20 + Math.random() * 10;

            return (
              <button
                key={building.id}
                onClick={() => onBuildingClick(building)}
                className="absolute transition-transform hover:scale-150"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  width: "12px",
                  height: "12px",
                  backgroundColor: selectedBuilding?.id === building.id ? "#1A1A1A" : "#6B6B6B",
                  border: "1px solid #1A1A1A",
                  borderRadius: "50%",
                }}
              />
            );
          })}
        </div>

        <div className="absolute top-4 left-4 bg-white border border-[#1A1A1A]/20 p-4 max-w-sm">
          <p style={{ fontSize: "11px", letterSpacing: "0.05em" }} className="mb-2 font-medium font-mono">
            MAPBOX_TOKEN_REQUIRED
          </p>
          <p style={{ fontSize: "12px", lineHeight: "1.5" }} className="text-[#6B6B6B]">
            Add your Mapbox token in BuildingMap.tsx to enable interactive mapping.
            Get a free token at{" "}
            <a
              href="https://account.mapbox.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-mono"
            >
              account.mapbox.com
            </a>
          </p>
        </div>

        <div className="absolute bottom-4 right-4 bg-white border border-[#1A1A1A]/20 px-3 py-2">
          <span style={{ fontSize: "11px", letterSpacing: "0.1em", fontWeight: 500 }} className="font-mono">
            {(city || "All").toUpperCase()}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      <div ref={mapContainer} className="w-full h-full" />

      <div className="absolute top-4 right-4 flex flex-col border border-[#1A1A1A]/30 bg-white shadow-sm overflow-hidden">
        <button
          onClick={handleZoomIn}
          className="w-9 h-9 flex items-center justify-center text-[#1A1A1A] hover:bg-[#F4F4F4] transition-colors"
          title="Zoom In"
          aria-label="Zoom In"
        >
          +
        </button>
        <button
          onClick={handleZoomOut}
          className="w-9 h-9 flex items-center justify-center text-[#1A1A1A] hover:bg-[#F4F4F4] transition-colors border-t border-[#1A1A1A]/20"
          title="Zoom Out"
          aria-label="Zoom Out"
        >
          -
        </button>
      </div>
    </div>
  );
}
