import { useEffect, useRef } from "react";
import type { Map as MlMap } from "maplibre-gl";

interface Props {
  map: MlMap;
  features: { id: string; feature: GeoJSON.Feature; color: string }[];
}

const SRC = "iso-src";
const FILL = "iso-fill";
const LINE = "iso-line";

export function IsochroneLayer({ map, features }: Props) {
  const initialized = useRef(false);

  // Convert features
  const fc: GeoJSON.FeatureCollection = {
    type: "FeatureCollection",
    features: features.map((f) => ({
      ...f.feature,
      properties: {
        ...(f.feature.properties ?? {}),
        color: f.color,
      },
    })),
  };

  useEffect(() => {
    if (!map) return;

    const initLayer = () => {
      // Style not ready
      if (!map.isStyleLoaded()) return;

      try {
        // SOURCE
        if (!map.getSource(SRC)) {
          map.addSource(SRC, {
            type: "geojson",
            data: fc,
          });
        }

        // FILL
        if (!map.getLayer(FILL)) {
          map.addLayer({
            id: FILL,
            type: "fill",
            source: SRC,
            paint: {
              "fill-color": ["get", "color"],
              "fill-opacity": 0.18,
            },
          });
        }

        // LINE
        if (!map.getLayer(LINE)) {
          map.addLayer({
            id: LINE,
            type: "line",
            source: SRC,
            paint: {
              "line-color": ["get", "color"],
              "line-width": 2.5,
            },
          });
        }

        initialized.current = true;
      } catch (err) {
        console.error("Layer init error:", err);
      }
    };

    // IMPORTANT
    map.on("styledata", initLayer);

    // First init
    initLayer();

    return () => {
      map.off("styledata", initLayer);

      // optional cleanup
      try {
        if (map.getLayer(LINE)) map.removeLayer(LINE);
        if (map.getLayer(FILL)) map.removeLayer(FILL);
        if (map.getSource(SRC)) map.removeSource(SRC);
      } catch {}
    };
  }, [map]);

  // Update ONLY data
  useEffect(() => {
    if (!map) return;
    if (!initialized.current) return;

    try {
      const source = map.getSource(SRC) as any;

      if (source) {
        source.setData(fc);
      }
    } catch (err) {
      console.error("setData error:", err);
    }
  }, [map, features]);

  return null;
}