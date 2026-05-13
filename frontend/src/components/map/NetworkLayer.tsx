import { useEffect } from "react";
import type { Map as MlMap } from "maplibre-gl";
import maplibregl from "maplibre-gl";
import type { RouteLine, Stop } from "@/lib/casablanca-data";

interface Props {
  map: MlMap;
  routes: RouteLine[];
  stops: Stop[];
  highlightRouteId?: string | null;
  onStopClick?: (stop: Stop) => void;
  onRouteClick?: (routeId: string) => void;
}

export function NetworkLayer({ map, routes, stops, highlightRouteId, onStopClick, onRouteClick }: Props) {
  useEffect(() => {
    const routesId = "routes-src";
    const stopsId = "stops-src";

    const fc = {
      type: "FeatureCollection" as const,
      features: routes.map((r) => ({
        type: "Feature" as const,
        properties: { id: r.id, color: r.color, type: r.type },
        geometry: r.geometry,
      })),
    };
    const stopsFc = {
      type: "FeatureCollection" as const,
      features: stops.map((s) => ({
        type: "Feature" as const,
        properties: { id: s.id, name: s.name, lines: s.lines.join(",") },
        geometry: { type: "Point" as const, coordinates: [s.lon, s.lat] },
      })),
    };

    if (!map.getSource(routesId)) {
      map.addSource(routesId, { type: "geojson", data: fc });
      map.addLayer({
        id: "routes-line",
        type: "line",
        source: routesId,
        paint: {
          "line-color": ["get", "color"],
          "line-width": [
            "case",
            ["==", ["get", "id"], highlightRouteId ?? ""], 6,
            ["==", ["get", "type"], "tram"], 4,
            3,
          ],
          "line-opacity": [
            "case",
            ["==", highlightRouteId ?? "", ""], 0.85,
            ["==", ["get", "id"], highlightRouteId ?? ""], 1,
            0.25,
          ],
        },
      });
    } else {
      (map.getSource(routesId) as maplibregl.GeoJSONSource).setData(fc);
      map.setPaintProperty("routes-line", "line-width", [
        "case",
        ["==", ["get", "id"], highlightRouteId ?? ""], 6,
        ["==", ["get", "type"], "tram"], 4,
        3,
      ]);
      map.setPaintProperty("routes-line", "line-opacity", [
        "case",
        ["==", highlightRouteId ?? "", ""], 0.85,
        ["==", ["get", "id"], highlightRouteId ?? ""], 1,
        0.25,
      ]);
    }

    if (!map.getSource(stopsId)) {
      map.addSource(stopsId, { type: "geojson", data: stopsFc });
      map.addLayer({
        id: "stops-circle",
        type: "circle",
        source: stopsId,
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 3, 14, 6],
          "circle-color": "#ffffff",
          "circle-stroke-color": "#1e88e5",
          "circle-stroke-width": 2,
        },
      });
    } else {
      (map.getSource(stopsId) as maplibregl.GeoJSONSource).setData(stopsFc);
    }

    const onStopClickHandler = (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
      const f = e.features?.[0];
      if (!f) return;
      const id = f.properties?.id as string;
      const s = stops.find((x) => x.id === id);
      if (s) onStopClick?.(s);
    };
    const onRouteClickHandler = (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
      const f = e.features?.[0];
      if (!f) return;
      onRouteClick?.(f.properties?.id as string);
    };
    const cursorEnter = () => (map.getCanvas().style.cursor = "pointer");
    const cursorLeave = () => (map.getCanvas().style.cursor = "");

    map.on("click", "stops-circle", onStopClickHandler);
    map.on("click", "routes-line", onRouteClickHandler);
    map.on("mouseenter", "stops-circle", cursorEnter);
    map.on("mouseleave", "stops-circle", cursorLeave);
    map.on("mouseenter", "routes-line", cursorEnter);
    map.on("mouseleave", "routes-line", cursorLeave);

    return () => {
      map.off("click", "stops-circle", onStopClickHandler);
      map.off("click", "routes-line", onRouteClickHandler);
      map.off("mouseenter", "stops-circle", cursorEnter);
      map.off("mouseleave", "stops-circle", cursorLeave);
      map.off("mouseenter", "routes-line", cursorEnter);
      map.off("mouseleave", "routes-line", cursorLeave);
    };
  }, [map, routes, stops, highlightRouteId, onStopClick, onRouteClick]);

  return null;
}
