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

// Replace with your Mapbox token: https://account.mapbox.com/access-tokens/
// If you don't have a token, get one free at https://account.mapbox.com/
// You can either paste it here or add VITE_MAPBOX_TOKEN to your .env file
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
          style: "mapbox://styles/mapbox/light-v11",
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

    const coords = cityCoordinates[city];
    map.current.flyTo({
      center: [coords.lng, coords.lat],
      zoom: coords.zoom,
      duration: 1500
    });
  }, [city]);

  useEffect(() => {
    if (!map.current) return;

    markers.current.forEach((marker: mapboxgl.Marker) => marker.remove());
    markers.current = [];

    buildings.forEach((building) => {
      const el = document.createElement("div");
      el.className = "building-marker";
      el.style.width = "12px";
      el.style.height = "12px";
      el.style.backgroundColor = selectedBuilding?.id === building.id ? "#1A1A1A" : "#6B6B6B";
      el.style.border = "1px solid #1A1A1A";
      el.style.borderRadius = "50%";
      el.style.cursor = "pointer";
      el.style.transition = "all 0.2s";

      el.addEventListener("mouseenter", () => {
        el.style.transform = "scale(1.5)";
      });

      el.addEventListener("mouseleave", () => {
        el.style.transform = "scale(1)";
      });

      el.addEventListener("click", () => {
        onBuildingClick(building);
      });

      const marker = new mapboxgl.Marker(el)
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
