import { useEffect, useRef } from "react";
import maplibregl, { Map as MLMap, StyleSpecification } from "maplibre-gl";
import { CASA_CENTER } from "@/lib/mock-data";

const LIGHT_STYLE = "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";

type Props = {
  onReady: (map: MLMap) => void;
  center?: [number, number];
  zoom?: number;
  className?: string;
  styleUrl?: string;
};

export function MapCanvas({ onReady, center = CASA_CENTER, zoom = 12, className, styleUrl = LIGHT_STYLE }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleUrl as string | StyleSpecification,
      center,
      zoom,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), "top-right");
    mapRef.current = map;
    map.on("load", () => onReady(map));
    map.on("error", (e) => {
      console.warn("Map error:", e?.error?.message);
    });

    // Resize map when the container changes size (sidebar collapse, window resize, panels)
    const ro = new ResizeObserver(() => {
      requestAnimationFrame(() => map.resize());
    });
    ro.observe(containerRef.current);
    const onWin = () => map.resize();
    window.addEventListener("resize", onWin);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onWin);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={containerRef} className={className ?? "absolute inset-0 h-full w-full"} />;
}
