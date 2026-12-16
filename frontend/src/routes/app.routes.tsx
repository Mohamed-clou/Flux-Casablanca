import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Map as MLMap } from "maplibre-gl";
import { MapCanvas } from "@/components/map-canvas";
import { api, type Route as RouteT } from "@/lib/api";
import { Search, TrainFront, Bus, Activity, Ruler, MapPinned } from "lucide-react";

export const Route = createFileRoute("/app/routes")({ component: RoutesPage });

function routeLengthKm(r: RouteT) {
  let km = 0;
  for (let i = 1; i < r.geometry.length; i++) {
    const [x1, y1] = r.geometry[i - 1]; const [x2, y2] = r.geometry[i];
    const dx = (x2 - x1) * 90; const dy = (y2 - y1) * 111;
    km += Math.sqrt(dx * dx + dy * dy);
  }
  return Math.round(km * 10) / 10;
}

function RoutesPage() {
  const mapRef = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "tram" | "bus">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const routesQ = useQuery({ queryKey: ["routes"], queryFn: api.routes });
  const liveQ = useQuery({
    queryKey: ["route-live", selectedId],
    queryFn: () => api.routeLive(selectedId!),
    enabled: !!selectedId,
    refetchInterval: 4000,
  });

  const filtered = useMemo(() => {
    let arr = routesQ.data ?? [];
    if (typeFilter !== "all") arr = arr.filter((r) => r.type === typeFilter);
    if (q) arr = arr.filter((r) => (r.long_name + " " + r.short_name).toLowerCase().includes(q.toLowerCase()));
    return arr;
  }, [routesQ.data, q, typeFilter]);

  const selected = routesQ.data?.find((r) => r.id === selectedId) ?? null;

  // All routes faint
  useEffect(() => {
    const m = mapRef.current; if (!m || !ready || !routesQ.data) return;
    if (!m.getSource("all-routes")) {
      m.addSource("all-routes", { type: "geojson", data: {
        type: "FeatureCollection", features: routesQ.data.map((r) => ({
          type: "Feature", properties: { color: r.color, id: r.id },
          geometry: { type: "LineString", coordinates: r.geometry },
        })) } });
      m.addLayer({ id: "all-routes-line", type: "line", source: "all-routes",
        paint: { "line-color": ["get", "color"], "line-width": 2, "line-opacity": 0.25 } });
    }
    if (!m.getSource("sel-route")) {
      m.addSource("sel-route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "sel-glow", type: "line", source: "sel-route",
        paint: { "line-color": ["get", "color"], "line-width": 12, "line-opacity": 0.3, "line-blur": 4 } });
      m.addLayer({ id: "sel-line", type: "line", source: "sel-route",
        paint: { "line-color": ["get", "color"], "line-width": 5 },
        layout: { "line-cap": "round", "line-join": "round" } });
      m.addLayer({ id: "sel-dash", type: "line", source: "sel-route",
        paint: { "line-color": "#fff", "line-width": 1.5, "line-dasharray": [1, 3], "line-opacity": 0.9 } });
    }
    if (!m.getSource("sel-stops")) {
      m.addSource("sel-stops", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "sel-stops-pt", type: "circle", source: "sel-stops",
        paint: { "circle-radius": 5, "circle-color": "#fff", "circle-stroke-color": ["get", "color"], "circle-stroke-width": 2 } });
    }
    if (!m.getSource("sel-vehicles")) {
      m.addSource("sel-vehicles", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "sel-vehicles-pt", type: "circle", source: "sel-vehicles",
        paint: { "circle-radius": 7, "circle-color": ["get", "color"], "circle-stroke-color": "#0b1220", "circle-stroke-width": 2 } });
    }
  }, [ready, routesQ.data]);

  // Update selection
  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return;
    const srcR = m.getSource("sel-route") as any;
    const srcS = m.getSource("sel-stops") as any;
    if (!srcR || !srcS) return;
    if (!selected) { srcR.setData({ type: "FeatureCollection", features: [] }); srcS.setData({ type: "FeatureCollection", features: [] }); return; }
    srcR.setData({ type: "FeatureCollection", features: [{ type: "Feature", properties: { color: selected.color },
      geometry: { type: "LineString", coordinates: selected.geometry } }] });
    srcS.setData({ type: "FeatureCollection", features: selected.geometry.map((c) => ({
      type: "Feature", properties: { color: selected.color }, geometry: { type: "Point", coordinates: c },
    })) });
    // Fit bounds
    const xs = selected.geometry.map((p) => p[0]); const ys = selected.geometry.map((p) => p[1]);
    m.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 80, duration: 800 });
  }, [selected, ready]);

  // Vehicles
  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    const src = m.getSource("sel-vehicles") as any; if (!src) return;
    src.setData({ type: "FeatureCollection", features: (Array.isArray(liveQ.data) ? liveQ.data : []).map((v: any) => ({
      type: "Feature", properties: { color: selected?.color ?? "#22d3ee" },
      geometry: { type: "Point", coordinates: [v.lon, v.lat] },
    })) });
  }, [liveQ.data, selected]);

  return (
    <div className="grid h-full" style={{ gridTemplateColumns: selected ? "320px 1fr 340px" : "320px 1fr" }}>
      <aside className="flex h-full min-h-0 flex-col border-r border-border bg-card/40">
        <div className="border-b border-border p-4">
          <h2 className="text-sm font-semibold">Routes</h2>
          <p className="text-xs text-muted-foreground">{filtered.length} of {routesQ.data?.length ?? 0}</p>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search route"
              className="w-full rounded-md border border-border bg-background py-1.5 pl-8 pr-2 text-sm outline-none focus:border-primary" />
          </div>
          <div className="mt-3 flex gap-1 text-xs">
            {(["all", "tram", "bus"] as const).map((t) => (
              <button key={t} onClick={() => setTypeFilter(t)}
                className={`rounded px-2 py-1 capitalize ${typeFilter === t ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>{t}</button>
            ))}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {filtered.map((r) => (
            <button key={r.id} onClick={() => setSelectedId(r.id)}
              className={`flex w-full items-center gap-3 border-b border-border/60 px-4 py-3 text-left hover:bg-secondary/60 ${selectedId === r.id ? "bg-secondary" : ""}`}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md font-bold text-[13px]" style={{ backgroundColor: r.color + "22", color: r.color }}>{r.short_name}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {r.type === "tram" ? <TrainFront className="h-3 w-3" /> : <Bus className="h-3 w-3" />}
                  {r.type.toUpperCase()}
                </div>
                <div className="truncate text-sm">{r.long_name}</div>
              </div>
            </button>
          ))}
        </div>
      </aside>

      <div className="relative h-full">
        <MapCanvas onReady={(m) => { mapRef.current = m; setReady(true); }} />
      </div>

      {selected && (
        <aside className="flex h-full min-h-0 flex-col border-l border-border bg-card/40">
          <div className="border-b border-border p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-md text-base font-bold" style={{ backgroundColor: selected.color + "22", color: selected.color }}>{selected.short_name}</span>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">{selected.type}</div>
                <h3 className="text-base font-semibold leading-tight">{selected.long_name}</h3>
              </div>
            </div>
            <button onClick={() => setSelectedId(null)} className="mt-3 text-xs text-muted-foreground hover:text-foreground">← Back to list</button>
          </div>
          <div className="grid grid-cols-3 border-b border-border">
            <Metric icon={<MapPinned className="h-3.5 w-3.5" />} label="Stops" value={selected.geometry.length.toString()} />
            <Metric icon={<Ruler className="h-3.5 w-3.5" />} label="Length" value={`${routeLengthKm(selected)} km`} />
            <Metric icon={<Activity className="h-3.5 w-3.5" />} label="Active" value={(Array.isArray(liveQ.data)? liveQ.data.length: 0).toString()} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Active vehicles</h4>
            <div className="space-y-1.5">
              {Array.isArray(liveQ.data) && liveQ.data.length > 0 ? liveQ.data.map((v: any) => (
                <div key={v.id} className="flex items-center justify-between rounded-md border border-border/60 bg-background/50 px-3 py-2 text-sm">
                  <span className="font-mono text-xs text-muted-foreground">{v.id}</span>
                  <span className="text-xs">{v.speed} km/h</span>
                  <span className={`text-xs ${v.status === "in_transit" ? "text-success" : v.status === "delayed" ? "text-warning" : "text-muted-foreground"}`}>{v.status.replace("_", " ")}</span>
                </div>
              )) : <p className="text-xs text-muted-foreground">No vehicles reporting.</p>}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="border-r border-border p-3 last:border-r-0">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">{icon}{label}</div>
      <div className="mt-1 text-base font-semibold">{value}</div>
    </div>
  );
}
