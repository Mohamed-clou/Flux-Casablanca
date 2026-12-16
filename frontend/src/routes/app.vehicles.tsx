import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Map as MLMap } from "maplibre-gl";
import { MapCanvas } from "@/components/map-canvas";
import { SearchBar } from "@/components/search-bar";
import { api, type Vehicle } from "@/lib/api";
import { Bus, TrainFront, Gauge, Clock, Activity, Filter, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/app/vehicles")({ component: VehiclesPage });

function VehiclesPage() {
  const mapRef = useRef<MLMap | null>(null);
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<Vehicle | null>(null);
  const [filter, setFilter] = useState<"all" | "tram" | "bus">("all");

  const vehicles = useQuery({ queryKey: ["vehicles"], queryFn: api.vehicles, refetchInterval: 2500 });
  const routes = useQuery({ queryKey: ["routes"], queryFn: api.routes });

  const filtered = useMemo(() => (vehicles.data ?? []).filter((v) => filter === "all" || v.type === filter), [vehicles.data, filter]);
  const isLoading = vehicles.isLoading || routes.isLoading;
  const hasError = vehicles.isError || routes.isError;

  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return;

    // Tracés de TOUS les véhicules visibles (fond, discret)
    if (!m.getSource("v-routes-all")) {
      m.addSource("v-routes-all", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "v-routes-all-line", type: "line", source: "v-routes-all",
        paint: { "line-color": ["get", "color"], "line-width": 2.5, "line-opacity": 0.35 },
        layout: { "line-cap": "round", "line-join": "round" } });
    }

    // Selected vehicle route geometry
    if (!m.getSource("v-route")) {
      m.addSource("v-route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "v-route-glow", type: "line", source: "v-route",
        paint: { "line-color": ["get", "color"], "line-width": 14, "line-opacity": 0.3, "line-blur": 4 } });
      m.addLayer({ id: "v-route-line", type: "line", source: "v-route",
        paint: { "line-color": ["get", "color"], "line-width": 5 },
        layout: { "line-cap": "round", "line-join": "round" } });
    }

    if (!m.getSource("vehicles")) {
      m.addSource("vehicles", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "vehicles-halo", type: "circle", source: "vehicles",
        paint: {
          "circle-radius": ["case", ["==", ["get", "selected"], true], 22, 17],
          "circle-color": ["case", ["==", ["get", "type"], "tram"], "#22d3ee", "#fb923c"],
          "circle-opacity": ["case", ["==", ["get", "selected"], true], 0.4, ["==", ["get", "dim"], true], 0.05, 0.18],
          "circle-blur": 0.4,
        } });
      m.addLayer({ id: "vehicles-icon", type: "circle", source: "vehicles",
        paint: {
          "circle-radius": ["case", ["==", ["get", "selected"], true], 13, 10],
          "circle-color": ["case", ["==", ["get", "type"], "tram"], "#22d3ee", "#fb923c"],
          "circle-opacity": ["case", ["==", ["get", "selected"], true], 1, ["==", ["get", "dim"], true], 0.2, 0.9],
          "circle-stroke-color": "#0f172a",
          "circle-stroke-width": 1.5,
        } });
      m.addLayer({ id: "vehicles-label", type: "symbol", source: "vehicles",
        layout: {
          "text-field": ["get", "route_short"],
          "text-size": 9,
          "text-font": ["Open Sans Bold"],
          "text-anchor": "center",
          "text-allow-overlap": true,
        },
        paint: {
          "text-color": "#0f172a",
          "text-halo-color": ["case", ["==", ["get", "type"], "tram"], "#bfdbfe", "#fdba74"],
          "text-halo-width": 1.2,
        } });
      const selectVehicle = (e: any) => {
        const id = (e.features?.[0]?.properties as any)?.id;
        const v = vehicles.data?.find((x) => x.id === id); if (v) setSelected(v);
      };
      m.on("click", "vehicles-icon", selectVehicle);
      m.on("click", "vehicles-label", selectVehicle);
      m.on("mouseenter", "vehicles-icon", () => { m.getCanvas().style.cursor = "pointer"; });
      m.on("mouseenter", "vehicles-label", () => { m.getCanvas().style.cursor = "pointer"; });
      m.on("mouseleave", "vehicles-icon", () => { m.getCanvas().style.cursor = ""; });
      m.on("mouseleave", "vehicles-label", () => { m.getCanvas().style.cursor = ""; });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, vehicles.data]);

  // Update vehicles data
  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    const src = m.getSource("vehicles") as any; if (!src) return;
    const selId = selected?.id;
    src.setData({ type: "FeatureCollection", features: filtered.map((v) => ({
      type: "Feature",
      properties: {
        id: v.id,
        type: v.type,
        bearing: v.bearing,
        route_short: v.route_short,
        selected: selId === v.id,
        dim: !!selId && selId !== v.id,
      },
      geometry: { type: "Point", coordinates: [v.lon, v.lat] },
    })) });
    if (selected) {
      const updated = filtered.find((v) => v.id === selected.id);
      if (updated && (updated.lat !== selected.lat || updated.lon !== selected.lon)) {
        setSelected(updated);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, selected?.id]);

  // Tracés des lignes pour tous les véhicules actuellement filtrés/visibles
  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    const src = m.getSource("v-routes-all") as any; if (!src) return;

    if (!routes.data) {
      src.setData({ type: "FeatureCollection", features: [] });
      return;
    }

    const routeMap = new Map(routes.data.map((r: any) => [r.id, r]));
    const seen = new Set<string>();
    const features: any[] = [];

    for (const v of filtered) {
      if (!v.route_id || seen.has(v.route_id)) continue;
      seen.add(v.route_id);
      const r = routeMap.get(v.route_id);
      if (!r) continue;
      features.push({
        type: "Feature",
        properties: { color: (r as any).color ?? (v.type === "tram" ? "#22d3ee" : "#fb923c") },
        geometry: { type: "LineString", coordinates: (r as any).geometry },
      });
    }

    src.setData({ type: "FeatureCollection", features });
  }, [filtered, routes.data]);

  // When selected vehicle changes, show its route + fly to it
  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    const src = m.getSource("v-route") as any; if (!src) return;
    if (!selected || !routes.data) { src.setData({ type: "FeatureCollection", features: [] }); return; }
    const r = routes.data.find((x: any) => x.id === selected.route_id);
    if (!r) { src.setData({ type: "FeatureCollection", features: [] }); return; }
    const color = (r as any).color ?? (selected.type === "tram" ? "#22d3ee" : "#fb923c");
    src.setData({ type: "FeatureCollection", features: [{
      type: "Feature", properties: { color },
      geometry: { type: "LineString", coordinates: (r as any).geometry },
    }] });
    m.flyTo({ center: [selected.lon, selected.lat], zoom: 14.5, duration: 800 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id, routes.data]);

  const refreshData = () => {
    void queryClient.invalidateQueries({ queryKey: ["vehicles"] });
    void queryClient.invalidateQueries({ queryKey: ["routes"] });
  };

  return (
    <div className="grid h-full min-h-0" style={{ gridTemplateColumns: selected ? "minmax(0,1fr) 360px" : "minmax(0,1fr)" }}>
      <div className="relative h-full min-w-0 overflow-hidden">
        <MapCanvas onReady={(m) => { mapRef.current = m; setReady(true); }} />

        {isLoading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/65 backdrop-blur-sm">
            <div className="rounded-lg border border-border bg-card px-4 py-3 text-sm shadow-lg">Loading vehicles…</div>
          </div>
        )}
        {hasError && !isLoading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/65 backdrop-blur-sm">
            <div className="max-w-sm rounded-lg border border-border bg-card p-4 text-center shadow-lg">
              <AlertTriangle className="mx-auto h-5 w-5 text-warning" />
              <p className="mt-2 text-sm font-medium">Live vehicle data is temporarily unavailable.</p>
              <button onClick={refreshData} className="mt-3 rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground">Retry</button>
            </div>
          </div>
        )}
        {!isLoading && !hasError && filtered.length === 0 && (
          <div className="absolute inset-x-4 top-4 z-20 flex justify-center">
            <div className="rounded-md border border-border bg-card px-3 py-2 text-xs text-muted-foreground">No vehicles match this filter.</div>
          </div>
        )}

        <div className="absolute left-4 right-4 top-4 z-10 flex flex-col gap-3 sm:flex-row sm:items-start">
          <SearchBar
            width="w-full sm:w-[280px]"
            placeholder="Search stops or routes…"
            onPickRoute={(r) => {
              const m = mapRef.current; if (!m) return;
              const xs = r.geometry.map((p) => p[0]); const ys = r.geometry.map((p) => p[1]);
              m.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 80, duration: 800 });
            }}
            onPickStop={(s) => {
              const m = mapRef.current; if (!m) return;
              m.flyTo({ center: [s.lon, s.lat], zoom: 15, duration: 700 });
            }}
          />
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card/95 px-3 py-2 backdrop-blur">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
              </span>
              <span className="text-xs"><span className="text-muted-foreground">Tracking</span> {filtered.length}</span>
            </div>
            <div className="flex items-center gap-1 border-l border-border pl-2">
              <Filter className="h-3 w-3 text-muted-foreground" />
              {(["all", "tram", "bus"] as const).map((t) => (
                <button key={t} onClick={() => setFilter(t)}
                  className={`rounded px-1.5 py-0.5 text-xs capitalize ${filter === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{t}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="absolute bottom-4 right-4 z-10 rounded-xl border border-border bg-card/95 p-3 text-xs shadow-lg backdrop-blur">
          <div className="mb-2 font-medium text-muted-foreground">Legend</div>
          <div className="flex items-center gap-2"><span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-bus/15 text-bus"><Bus className="h-3 w-3" /></span><span>Bus</span></div>
          <div className="mt-1 flex items-center gap-2"><span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-tram/15 text-tram"><TrainFront className="h-3 w-3" /></span><span>Tram</span></div>
        </div>

        {selected && (
          <div className="absolute bottom-4 left-4 z-10 rounded-lg border border-border bg-card/95 px-3 py-2 text-xs backdrop-blur">
            <button onClick={() => setSelected(null)} className="text-muted-foreground hover:text-foreground">← Show all vehicles</button>
          </div>
        )}
      </div>

      {selected && (
        <aside className="flex h-full min-h-0 flex-col overflow-y-auto border-l border-border bg-card/80 backdrop-blur">
          <div className="flex items-start justify-between border-b border-border p-4">
            <div className="flex items-center gap-3">
              <div className={`grid h-10 w-10 place-items-center rounded-md ${selected.type === "tram" ? "bg-tram/15 text-tram" : "bg-bus/15 text-bus"}`}>
                {selected.type === "tram" ? <TrainFront className="h-5 w-5" /> : <Bus className="h-5 w-5" />}
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Vehicle</div>
                <h3 className="font-mono text-base font-semibold">{selected.id}</h3>
              </div>
            </div>
            <button onClick={() => setSelected(null)} className="rounded p-1 text-muted-foreground hover:bg-secondary">✕</button>
          </div>

          <div className="grid grid-cols-2 border-b border-border">
            <Stat icon={<Gauge className="h-3.5 w-3.5" />} label="Speed" value={`${selected.speed} km/h`} />
            <Stat icon={<Activity className="h-3.5 w-3.5" />} label="Status" value={selected.status.replace("_", " ")} />
            <Stat icon={<Clock className="h-3.5 w-3.5" />} label="ETA next stop" value={`${selected.eta_min} min`} />
            <Stat label="Route" value={selected.route_short} />
          </div>

          <div className="space-y-3 p-4 text-sm">
            <Row label="Next stop" value={selected.next_stop} />
            <Row label="Bearing" value={`${Math.round(selected.bearing)}°`} />
            <Row label="Position" value={`${selected.lat.toFixed(4)}, ${selected.lon.toFixed(4)}`} />
          </div>
        </aside>
      )}
    </div>
  );
}

function Stat({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div className="border-r border-border p-3 last:border-r-0 [&:nth-child(2n)]:border-r-0">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">{icon}{label}</div>
      <div className="mt-1 text-sm font-semibold capitalize">{value}</div>
    </div>
  );
}
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="font-mono text-xs">{value}</span>
    </div>
  );
}