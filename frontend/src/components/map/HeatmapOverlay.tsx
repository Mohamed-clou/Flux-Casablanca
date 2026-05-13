import { useEffect } from "react";
import type { Map as MlMap } from "maplibre-gl";
import type { HeatPoint } from "@/lib/casablanca-data";

interface Props {
  map: MlMap;
  data: HeatPoint[];
  intensity?: number;
}

export function HeatmapOverlay({
  map,
  data,
  intensity = 1,
}: Props) {
  useEffect(() => {
    if (!map) return;

    const srcId = "heatmap-src";
    const lyrId = "heatmap-layer";

    const fc: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features: data.map((p) => ({
        type: "Feature",
        properties: {
          weight: p.weight,
        },
        geometry: {
          type: "Point",
          coordinates: [p.lon, p.lat],
        },
      })),
    };

    const applyHeatmap = () => {
      // IMPORTANT
      if (!map.isStyleLoaded()) return;

      try {
        // Remove old layer
        if (map.getLayer(lyrId)) {
          map.removeLayer(lyrId);
        }

        // Remove old source
        if (map.getSource(srcId)) {
          map.removeSource(srcId);
        }

        // Add source
        map.addSource(srcId, {
          type: "geojson",
          data: fc,
        });

        // Add layer
        map.addLayer({
          id: lyrId,
          type: "heatmap",
          source: srcId,
          paint: {
            "heatmap-weight": [
              "interpolate",
              ["linear"],
              ["get", "weight"],
              0,
              0,
              1,
              intensity,
            ],

            "heatmap-intensity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              0,
              1,
              15,
              3,
            ],

            "heatmap-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              0,
              20,
              15,
              50,
            ],

            "heatmap-opacity": 0.85,

            "heatmap-color": [
              "interpolate",
              ["linear"],
              ["heatmap-density"],

              0,
              "rgba(33,102,172,0)",

              0.2,
              "rgb(103,169,207)",

              0.4,
              "rgb(209,229,240)",

              0.6,
              "rgb(253,219,199)",

              0.8,
              "rgb(239,138,98)",

              1,
              "rgb(178,24,43)",
            ],
          },
        });
      } catch (err) {
        console.error("Heatmap error:", err);
      }
    };

    // Wait for style
    if (map.isStyleLoaded()) {
      applyHeatmap();
    } else {
      map.once("load", applyHeatmap);
    }

    return () => {
      try {
        if (!map.isStyleLoaded()) return;

        if (map.getLayer(lyrId)) {
          map.removeLayer(lyrId);
        }

        if (map.getSource(srcId)) {
          map.removeSource(srcId);
        }
      } catch (err) {
        console.error("Heatmap cleanup error:", err);
      }
    };
  }, [map, data, intensity]);

  return null;
}