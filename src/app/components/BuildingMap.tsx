import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Building } from "./mockData";

interface BuildingMapProps {
  city: "Dallas" | "Austin" | "Fort Worth";
  buildings: Building[];
  selectedBuilding: Building | null;
  onBuildingClick: (building: Building) => void;
}

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || "YOUR_MAPBOX_TOKEN_HERE";

const cityCoordinates = {
  Dallas: { lng: -96.797, lat: 32.776, zoom: 11 },
  Austin: { lng: -97.743, lat: 30.267, zoom: 11 },
  "Fort Worth": { lng: -97.3308, lat: 32.7254, zoom: 11 }
};

export function BuildingMap({ city, buildings, selectedBuilding, onBuildingClick }: BuildingMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<mapboxgl.Marker[]>([]);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    if (!mapContainer.current) return;

    // Check if token is valid
    if (!MAPBOX_TOKEN || MAPBOX_TOKEN === "YOUR_MAPBOX_TOKEN_HERE") {
      setMapError(true);
      return;
    }

    mapboxgl.accessToken = MAPBOX_TOKEN;

    if (!map.current) {
      try {
        map.current = new mapboxgl.Map({
          container: mapContainer.current,
          style: "mapbox://styles/mapbox/satellite-streets-v12",
          center: [cityCoordinates[city].lng, cityCoordinates[city].lat],
          zoom: cityCoordinates[city].zoom
        });

        map.current.on("load", () => {
          // Remove labels for a cleaner look
          const layers = map.current?.getStyle()?.layers || [];
          layers.forEach((layer: any) => {
            if (layer.type === "symbol" && layer.id.includes("label")) {
              map.current?.setLayoutProperty(layer.id, "visibility", "none");
            }
          });

          // Add source and layers for highlighting the building footprint
          if (!map.current?.getSource("highlighted-building")) {
            map.current?.addSource("highlighted-building", {
              type: "geojson",
              data: {
                type: "FeatureCollection",
                features: []
              }
            });

            map.current?.addLayer({
              id: "highlighted-building-fill",
              type: "fill",
              source: "highlighted-building",
              paint: {
                "fill-color": "#4CAF50",
                "fill-opacity": 0.3
              }
            });

            map.current?.addLayer({
              id: "highlighted-building-line",
              type: "line",
              source: "highlighted-building",
              paint: {
                "line-color": "#4CAF50",
                "line-width": 3
              }
            });
          }
        });

        map.current.on("error", () => {
          setMapError(true);
        });
      } catch (error) {
        setMapError(true);
      }
    }

    return () => {
      markers.current.forEach((marker: mapboxgl.Marker) => marker.remove());
      markers.current = [];
    };
  }, []);

  useEffect(() => {
    if (!map.current) return;

    if (selectedBuilding) {
      // Zoom into the selected building
      map.current.flyTo({
        center: [selectedBuilding.lng, selectedBuilding.lat],
        zoom: 17.5,
        pitch: 0,
        bearing: 0,
        duration: 2000,
        essential: true
      });

      // After flying, query the Mapbox vector building layer to highlight the footprint
      const highlightFeature = () => {
        if (!map.current || !selectedBuilding) return;
        
        try {
          const point = map.current.project([selectedBuilding.lng, selectedBuilding.lat]);
          // satellite-streets-v12 includes 'building' and 'building-outline' layers under the source feature
          const features = map.current.queryRenderedFeatures(point);
          const buildingFeature = features.find(f => f.sourceLayer === "building");
          
          const source = map.current.getSource("highlighted-building") as mapboxgl.GeoJSONSource;
          if (source) {
            if (buildingFeature) {
              source.setData(buildingFeature as any);
            } else {
              // If no explicit vector is found, draw a small highlighted box or clear it
              source.setData({ type: "FeatureCollection", features: [] });
            }
          }
        } catch (e) {
          console.error("Error highlighting building:", e);
        }
      };

      map.current.once("moveend", highlightFeature);
      return () => {
        map.current?.off("moveend", highlightFeature);
      };
    } else {
      // Clear highlight
      const source = map.current.getSource("highlighted-building") as mapboxgl.GeoJSONSource;
      if (source) {
        source.setData({ type: "FeatureCollection", features: [] });
      }

      // Zoom back out to the city view
      const coords = cityCoordinates[city];
      map.current.flyTo({
        center: [coords.lng, coords.lat],
        zoom: coords.zoom,
        pitch: 0,
        bearing: 0,
        duration: 1500
      });
    }
  }, [city, selectedBuilding]);

  useEffect(() => {
    if (!map.current) return;

    markers.current.forEach((marker: mapboxgl.Marker) => marker.remove());
    markers.current = [];

    buildings.forEach((building) => {
      const container = document.createElement("div");
      container.style.width = "14px";
      container.style.height = "14px";
      container.style.display = "flex";
      container.style.alignItems = "center";
      container.style.justifyContent = "center";

      const el = document.createElement("div");
      el.className = "building-marker";
      el.style.width = "100%";
      el.style.height = "100%";
      
      const viabilityColor = building.viabilityScore >= 90 ? "#4CAF50" : "#F44336"; // Green if highly viable, else Red
      
      el.style.backgroundColor = selectedBuilding?.id === building.id ? "#FFFFFF" : viabilityColor;
      el.style.border = "2px solid #FFFFFF";
      if (selectedBuilding?.id === building.id) {
          el.style.border = `2px solid ${viabilityColor}`;
      }
      
      el.style.borderRadius = "50%";
      el.style.cursor = "pointer";
      el.style.transition = "transform 0.2s ease-out, background-color 0.2s";
      el.style.boxShadow = "0 2px 4px rgba(0,0,0,0.3)";

      container.appendChild(el);

      container.addEventListener("mouseenter", () => {
        el.style.transform = "scale(1.5)";
        container.style.zIndex = "10";
      });

      container.addEventListener("mouseleave", () => {
        el.style.transform = "scale(1)";
        container.style.zIndex = "1";
      });

      container.addEventListener("click", () => {
        onBuildingClick(building);
      });

      const marker = new mapboxgl.Marker(container)
        .setLngLat([building.lng, building.lat])
        .addTo(map.current!);

      markers.current.push(marker);
    });
  }, [buildings, selectedBuilding, onBuildingClick]);

  if (mapError) {
    return (
      <div className="w-full h-full bg-[#E8E8E8] relative overflow-hidden">
        {/* Stylized map placeholder */}
        <svg className="w-full h-full opacity-20" viewBox="0 0 1000 1000">
          <defs>
            <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
              <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#1A1A1A" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="1000" height="1000" fill="url(#grid)" />
          {/* Organic shapes for roads/areas */}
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

        {/* Building markers */}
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
                  borderRadius: "50%"
                }}
              />
            );
          })}
        </div>

        {/* Mapbox token message */}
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
            {city.toUpperCase()}
          </span>
        </div>
      </div>
    );
  }

  return <div ref={mapContainer} className="w-full h-full" />;
}
