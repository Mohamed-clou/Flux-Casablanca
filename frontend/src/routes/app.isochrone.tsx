import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { Map as MLMap } from "maplibre-gl";
import { MapCanvas } from "@/components/map-canvas";
import { api } from "@/lib/api";
import { Compass, Play } from "lucide-react";

export const Route = createFileRoute("/app/isochrone")({ component: IsochronePage });

function IsochronePage() {
  const mapRef = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
  const stops = useQuery({ queryKey: ["stops"], queryFn: api.stops });
  const [originId, setOriginId] = useState<string>("");
  const [minutes, setMinutes] = useState(15);
  const gen = useMutation({ mutationFn: () => api.isochrone(originId || stops.data?.[0]?.id || "", minutes) });

  useEffect(() => { if (!originId && stops.data?.length) setOriginId(stops.data[0].id); }, [stops.data, originId]);

  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return;
    if (!m.getSource("iso-poly")) {
      m.addSource("iso-poly", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "iso-fill", type: "fill", source: "iso-poly",
        paint: { "fill-color": "#22d3ee", "fill-opacity": 0.18 } });
      m.addLayer({ id: "iso-line", type: "line", source: "iso-poly",
        paint: { "line-color": "#22d3ee", "line-width": 2, "line-dasharray": [3, 2] } });
    }
    if (!m.getSource("iso-stops")) {
      m.addSource("iso-stops", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "iso-stops-c", type: "circle", source: "iso-stops",
        paint: { "circle-radius": 4, "circle-color": "#22d3ee", "circle-stroke-color": "#0b1220", "circle-stroke-width": 1.5 } });
    }
    if (!m.getSource("iso-origin")) {
      m.addSource("iso-origin", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "iso-origin-c", type: "circle", source: "iso-origin",
        paint: { "circle-radius": 10, "circle-color": "#fb923c", "circle-stroke-color": "#fff", "circle-stroke-width": 3 } });
    }
  }, [ready]);

  useEffect(() => {
    const m = mapRef.current; if (!m || !gen.data) return;
    const poly = m.getSource("iso-poly") as any;
    const sps = m.getSource("iso-stops") as any;
    const org = m.getSource("iso-origin") as any;
    poly.setData({ type: "FeatureCollection", features: [{
      type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [gen.data.polygon] },
    }] });
    sps.setData({ type: "FeatureCollection", features: gen.data.reachable_stops.map((s: any) => ({
      type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [s.lon, s.lat] },
    })) });
    org.setData({ type: "FeatureCollection", features: [{
      type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [gen.data.origin.lon, gen.data.origin.lat] },
    }] });
    const xs = gen.data.polygon.map((p: any) => p[0]); const ys = gen.data.polygon.map((p: any) => p[1]);
    m.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 80, duration: 800 });
  }, [gen.data]);

  return (
    <div className="grid h-full" style={{ gridTemplateColumns: "320px 1fr 300px" }}>
      <aside className="flex h-full flex-col border-r border-border bg-card/40">
        <div className="border-b border-border p-4">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">Accessibility</h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Compute reachable area from a stop within a time budget.</p>
        </div>
        <div className="space-y-4 p-4">
          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">Origin stop</label>
            <select value={originId} onChange={(e) => setOriginId(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm outline-none focus:border-primary">
              {stops.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs uppercase tracking-wider text-muted-foreground">Time budget</label>
              <span className="font-mono text-xs">{minutes} min</span>
            </div>
            <input type="range" min={5} max={45} step={5} value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))} className="w-full accent-primary" />
            <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
              <span>5</span><span>15</span><span>30</span><span>45</span>
            </div>
          </div>
          <button onClick={() => gen.mutate()} disabled={gen.isPending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
            <Play className="h-3.5 w-3.5" /> {gen.isPending ? "Computing..." : "Generate isochrone"}
          </button>
        </div>
      </aside>

      <div className="relative h-full">
        <MapCanvas onReady={(m) => { mapRef.current = m; setReady(true); }} />
        <div className="pointer-events-none absolute left-4 top-4 rounded-md border border-border bg-card/95 px-3 py-2 text-xs backdrop-blur">
          <div className="flex items-center gap-2"><span className="h-2 w-6 bg-accent/40" />Reachable area</div>
          <div className="mt-1 flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-accent" />Reachable stop</div>
          <div className="mt-1 flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-bus" />Origin</div>
        </div>
      </div>

      <aside className="flex h-full flex-col border-l border-border bg-card/40">
        <div className="border-b border-border p-4">
          <h3 className="text-sm font-semibold">Analysis</h3>
        </div>
        {gen.data ? (
          <div className="space-y-3 p-4">
            <Big label="Reachable stops" value={gen.data.stops_reached.toString()} />
            <Big label="Coverage area" value={`${gen.data.coverage_km2} km²`} />
            <Big label="Routes reached" value={gen.data.routes_reached.toString()} />
            <Big label="Time budget" value={`${gen.data.minutes} min`} />
            <div className="rounded-md border border-border/60 bg-background/40 p-3 text-xs text-muted-foreground">
              Computed from <span className="text-foreground">{gen.data.origin.name}</span> assuming average walking + transit time.
            </div>
          </div>
        ) : (
          <div className="p-4 text-xs text-muted-foreground">Pick a stop and time budget, then generate the isochrone.</div>
        )}
      </aside>
    </div>
  );
}

function Big({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border/60 bg-background/40 p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-semibold tracking-tight">{value}</div>
    </div>
  );
}
