import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Map as MLMap } from "maplibre-gl";
import maplibregl from "maplibre-gl";
import { MapCanvas } from "@/components/map-canvas";
import { SearchBar } from "@/components/search-bar";
import { api, type Stop } from "@/lib/api";
import { Search, MapPin, Filter, TrainFront, Bus, Clock } from "lucide-react";

export const Route = createFileRoute("/app/stops")({ component: StopsPage });

function StopsPage() {
  const mapRef = useRef<MLMap | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "tram" | "bus">("all");
  const [selected, setSelected] = useState<Stop | null>(null);

  const stopsQ = useQuery({ queryKey: ["stops"], queryFn: api.stops });
  const schedule = useQuery({
    queryKey: ["schedule", selected?.id],
    queryFn: () => api.stopSchedule(selected!.id),
    enabled: !!selected,
  });

  const filtered = useMemo(() => {
    let arr = stopsQ.data ?? [];
    if (typeFilter !== "all") arr = arr.filter((s) => s.type === typeFilter || s.type === "multi");
    if (q) arr = arr.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()));
    return arr;
  }, [stopsQ.data, q, typeFilter]);

  useEffect(() => {
    const m = mapRef.current; if (!m || !ready || !stopsQ.data) return;
    if (!m.getSource("stops")) {
      m.addSource("stops", {
        type: "geojson",
        cluster: true, clusterMaxZoom: 14, clusterRadius: 45,
        data: { type: "FeatureCollection", features: stopsQ.data.map((s) => ({
          type: "Feature", properties: { id: s.id, name: s.name, type: s.type, lines: s.lines.join(", ") },
          geometry: { type: "Point", coordinates: [s.lon, s.lat] },
        })) },
      });
      m.addLayer({ id: "clusters", type: "circle", source: "stops", filter: ["has", "point_count"],
        paint: {
          "circle-color": ["step", ["get", "point_count"], "#0ea5e9", 5, "#22d3ee", 15, "#67e8f9"],
          "circle-radius": ["step", ["get", "point_count"], 16, 5, 22, 15, 28],
          "circle-opacity": 0.85, "circle-stroke-color": "#0b1220", "circle-stroke-width": 2,
        } });
      m.addLayer({ id: "cluster-count", type: "symbol", source: "stops", filter: ["has", "point_count"],
        layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 12, "text-font": ["Open Sans Bold"] },
        paint: { "text-color": "#0b1220" } });
      m.addLayer({ id: "stop-point", type: "circle", source: "stops", filter: ["!", ["has", "point_count"]],
        paint: { "circle-radius": 6, "circle-color": "#fff",
          "circle-stroke-color": ["case", ["==", ["get", "type"], "tram"], "#22d3ee", ["==", ["get", "type"], "bus"], "#fb923c", "#a78bfa"],
          "circle-stroke-width": 2.5, "circle-opacity": 1, "circle-stroke-opacity": 1 } });
      m.addLayer({ id: "stop-selected", type: "circle", source: "stops",
        filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "id"], ""]],
        paint: { "circle-radius": 18, "circle-color": "#22d3ee", "circle-opacity": 0.4, "circle-blur": 0.3 } });
      m.addLayer({ id: "stop-selected-ring", type: "circle", source: "stops",
        filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "id"], ""]],
        paint: { "circle-radius": 11, "circle-color": "transparent", "circle-stroke-color": "#22d3ee", "circle-stroke-width": 2.5 } });

      m.on("click", "stop-point", (e) => {
        const f = e.features?.[0]; if (!f) return;
        const id = (f.properties as any).id;
        const s = stopsQ.data?.find((x) => x.id === id); if (s) setSelected(s);
      });
      m.on("click", "clusters", (e) => {
        const f = e.features?.[0] as any; if (!f) return;
        const src = m.getSource("stops") as any;
        src.getClusterExpansionZoom(f.properties.cluster_id, (err: any, zoom: number) => {
          if (err) return;
          m.easeTo({ center: f.geometry.coordinates, zoom });
        });
      });
      m.on("mouseenter", "stop-point", () => { m.getCanvas().style.cursor = "pointer"; });
      m.on("mouseleave", "stop-point", () => { m.getCanvas().style.cursor = ""; });
    }
  }, [ready, stopsQ.data]);

  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    popupRef.current?.remove(); popupRef.current = null;
    if (m.getLayer("stop-selected")) m.setFilter("stop-selected", ["all", ["!", ["has", "point_count"]], ["==", ["get", "id"], selected?.id ?? ""]]);
    if (m.getLayer("stop-selected-ring")) m.setFilter("stop-selected-ring", ["all", ["!", ["has", "point_count"]], ["==", ["get", "id"], selected?.id ?? ""]]);
    if (m.getLayer("stop-point")) {
      m.setPaintProperty("stop-point", "circle-opacity", selected ? ["case", ["==", ["get", "id"], selected.id], 1, 0.25] : 1);
      m.setPaintProperty("stop-point", "circle-stroke-opacity", selected ? ["case", ["==", ["get", "id"], selected.id], 1, 0.3] : 1);
    }
    if (selected) {
      m.flyTo({ center: [selected.lon, selected.lat], zoom: 15, duration: 700 });
      popupRef.current = new maplibregl.Popup({ offset: 16, closeButton: true })
        .setLngLat([selected.lon, selected.lat])
        .setHTML(`<div style="font-size:12px;min-width:160px"><div style="font-weight:600;font-size:13px">${selected.name}</div><div style="opacity:.7;margin-top:2px">Lines: ${selected.lines.join(", ")}</div><div style="opacity:.5;margin-top:2px;font-family:ui-monospace,monospace;font-size:10px">${selected.id}</div></div>`)
        .addTo(m);
      popupRef.current.on("close", () => setSelected(null));
    }
  }, [selected]);

  return (
    <div className="grid h-full" style={{ gridTemplateColumns: selected ? "320px 1fr 360px" : "320px 1fr" }}>
      <aside className="flex h-full min-h-0 flex-col border-r border-border bg-card/40">
        <div className="border-b border-border p-4">
          <h2 className="text-sm font-semibold">Stops</h2>
          <p className="text-xs text-muted-foreground">{filtered.length} of {stopsQ.data?.length ?? 0}</p>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter list"
              className="w-full rounded-md border border-border bg-background py-1.5 pl-8 pr-2 text-sm outline-none focus:border-primary" />
          </div>
          <div className="mt-3 flex items-center gap-1 text-xs">
            <Filter className="mr-1 h-3 w-3 text-muted-foreground" />
            {(["all", "tram", "bus"] as const).map((t) => (
              <button key={t} onClick={() => setTypeFilter(t)}
                className={`rounded px-2 py-1 capitalize ${typeFilter === t ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>{t}</button>
            ))}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {filtered.map((s) => (
            <button key={s.id} onClick={() => setSelected(s)}
              className={`flex w-full items-start gap-3 border-b border-border/60 px-4 py-3 text-left hover:bg-secondary/60 ${selected?.id === s.id ? "bg-secondary" : ""}`}>
              <div className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md ${s.type === "tram" ? "bg-tram/15 text-tram" : s.type === "bus" ? "bg-bus/15 text-bus" : "bg-accent/15 text-accent"}`}>
                <MapPin className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm">{s.name}</div>
                <div className="mt-0.5 flex flex-wrap gap-1">
                  {s.lines.map((l) => <span key={l} className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium">{l}</span>)}
                </div>
              </div>
            </button>
          ))}
        </div>
      </aside>

      <div className="relative h-full">
        <MapCanvas onReady={(m) => { mapRef.current = m; setReady(true); }} />
        <div className="absolute left-4 top-4 z-10">
          <SearchBar
            width="w-[300px]"
            placeholder="Search any stop or route…"
            onPickStop={(s) => setSelected(s)}
          />
        </div>
      </div>

      {selected && (
        <aside className="flex h-full min-h-0 flex-col border-l border-border bg-card/40">
          <div className="flex items-start justify-between border-b border-border p-4">
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Stop</div>
              <h3 className="mt-0.5 text-base font-semibold">{selected.name}</h3>
              <div className="mt-1 font-mono text-[11px] text-muted-foreground">{selected.id} · {selected.lat.toFixed(4)}, {selected.lon.toFixed(4)}</div>
            </div>
            <button onClick={() => setSelected(null)} className="rounded p-1 text-muted-foreground hover:bg-secondary">✕</button>
          </div>
          <div className="space-y-5 overflow-y-auto p-4">
            <section>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Lines</h4>
              <div className="flex flex-wrap gap-2">
                {selected.lines.map((l) => (
                  <span key={l} className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-xs">
                    {selected.type === "bus" ? <Bus className="h-3 w-3 text-bus" /> : <TrainFront className="h-3 w-3 text-tram" />}
                    {l}
                  </span>
                ))}
              </div>
            </section>
            <section>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                <Clock className="h-3 w-3" /> Next departures
              </h4>
              <div className="space-y-1.5">
                {schedule.data?.map((d, i) => (
                  <div key={i} className="flex items-center justify-between rounded-md border border-border/60 bg-background/50 px-3 py-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${d.type === "tram" ? "bg-tram/15 text-tram" : "bg-bus/15 text-bus"}`}>{d.route}</span>
                      <span className="truncate text-xs text-muted-foreground">{d.headsign}</span>
                    </div>
                    <span className="font-mono text-xs">{d.eta_min} min</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </aside>
      )}
    </div>
  );
}
