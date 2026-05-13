import { useEffect, useRef, useState } from "react";
import maplibregl, { Map as MlMap } from "maplibre-gl";
import { CASA_CENTER } from "@/lib/casablanca-data";

interface Props {
  children?: (map: MlMap) => React.ReactNode;
  onMapReady?: (map: MlMap) => void;
  className?: string;
  interactive?: boolean;
}

// Free OSM raster style — no API key required.
const OSM_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
      maxzoom: 19,
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

export function MapComponent({ children, onMapReady, className, interactive = true }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: ref.current,
      style: OSM_STYLE,
      center: CASA_CENTER,
      zoom: 11.5,
      interactive,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("load", () => {
      mapRef.current = map;
      setReady(true);
      onMapReady?.(map);
      map.resize();
    });
    const ro = new ResizeObserver(() => {
      try { map.resize(); } catch { /* noop */ }
    });
    ro.observe(ref.current);
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={className ?? "absolute inset-0"} style={{ minHeight: 200 }}>
      <div ref={ref} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      {ready && mapRef.current && children?.(mapRef.current)}
    </div>
  );
}
