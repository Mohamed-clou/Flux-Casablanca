import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Map as MLMap } from "maplibre-gl";
import { MapCanvas } from "@/components/map-canvas";
import { api } from "@/lib/api";
import { Flame, Activity, Network as NetIcon, Gauge } from "lucide-react";

export const Route = createFileRoute("/admin/network")({ component: NetworkAnalysis });

function NetworkAnalysis() {
  const mapRef = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
  const heat = useQuery({ queryKey: ["heatmap"], queryFn: api.heatmap });
  const geo = useQuery({ queryKey: ["network-geo"], queryFn: api.networkGeoJSON });
  const stats = useQuery({ queryKey: ["dash"], queryFn: api.dashboardStats });

  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return;
    if (geo.data && !m.getSource("net")) {
      m.addSource("net", { type: "geojson", data: geo.data as any });
      m.addLayer({ id: "net-line", type: "line", source: "net",
        paint: { "line-color": ["get", "color"], "line-width": 2, "line-opacity": 0.7 } });
    }
    if (heat.data && !m.getSource("heat")) {
      m.addSource("heat", { type: "geojson", data: {
        type: "FeatureCollection",
        features: heat.data.map((p: any) => ({ type: "Feature", properties: { w: p.weight }, geometry: { type: "Point", coordinates: [p.lon, p.lat] } })),
      } });
      m.addLayer({ id: "heat-layer", type: "heatmap", source: "heat",
        paint: {
          "heatmap-weight": ["interpolate", ["linear"], ["get", "w"], 0, 0, 6, 1],
          "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 10, 1, 16, 3],
          "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 10, 18, 16, 40],
          "heatmap-opacity": 0.85,
          "heatmap-color": [
            "interpolate", ["linear"], ["heatmap-density"],
            0, "rgba(0,0,0,0)",
            0.2, "rgba(34,211,238,0.4)",
            0.5, "rgba(56,189,248,0.7)",
            0.8, "rgba(251,146,60,0.85)",
            1, "rgba(244,63,94,0.95)",
          ],
        } });
    }
  }, [ready, heat.data, geo.data]);

  return (
    <div className="grid h-full" style={{ gridTemplateColumns: "1fr 320px", height: "calc(100vh - 56px)" }}>
      <div className="relative">
        <MapCanvas onReady={(m) => { mapRef.current = m; setReady(true); }} />
        <div className="absolute left-4 top-4 rounded-md border border-border bg-card/95 px-3 py-2 text-xs backdrop-blur">
          <div className="font-semibold">Network heatmap</div>
          <div className="mt-1 flex h-2 w-40 overflow-hidden rounded">
            <div className="flex-1 bg-[linear-gradient(to_right,rgba(34,211,238,0.4),rgba(56,189,248,0.8),rgba(251,146,60,0.9),rgba(244,63,94,1))]" />
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-muted-foreground"><span>Low</span><span>High</span></div>
        </div>
      </div>
      <aside className="space-y-4 overflow-y-auto border-l border-border bg-card/30 p-5">
        <h2 className="text-sm font-semibold">Network Analysis</h2>
        <Tile icon={<NetIcon className="h-4 w-4" />} label="Network coverage" value={`${stats.data?.network_coverage_km2 ?? 0} km²`} />
        <Tile icon={<Flame className="h-4 w-4 text-warning" />} label="Heatmap points" value={(heat.data?.length ?? 0).toString()} />
        <Tile icon={<Activity className="h-4 w-4 text-success" />} label="Feed health" value="98%" />
        <Tile icon={<Gauge className="h-4 w-4" />} label="Average frequency" value="6 min" />
        <div className="rounded-lg border border-border bg-background/40 p-3 text-xs text-muted-foreground">
          Heatmap weights are derived from stop importance (line count + interchange). The polyline overlay shows full network GeoJSON.
        </div>
      </aside>
    </div>
  );
}

function Tile({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-background/40 p-3">
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">{icon}{label}</div>
      <div className="mt-1 text-xl font-semibold">{value}</div>
    </div>
  );
}
