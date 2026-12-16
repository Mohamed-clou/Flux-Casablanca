import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Map as MLMap } from "maplibre-gl";
import { MapCanvas } from "@/components/map-canvas";
import { api } from "@/lib/api";
import { CASA_CENTER } from "@/lib/mock-data";
import { Radar, MapPin, Footprints, LocateFixed, Loader2, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/app/nearby")({ component: NearbyPage });

function NearbyPage() {
  const mapRef = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
  const [pos, setPos] = useState<[number, number]>(CASA_CENTER);
  const [radius, setRadius] = useState(600);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const nearby = useQuery({ queryKey: ["nearby", pos[0], pos[1]], queryFn: () => api.nearby(pos[1], pos[0]) });

  function locate() {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported in this browser.");
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPos([p.coords.longitude, p.coords.latitude]);
        setLocating(false);
      },
      (error) => {
        setLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError("Location permission was denied. You can still browse nearby stops from the default area.");
        } else {
          setLocationError("We could not determine your location. Please try again.");
        }
        setPos(CASA_CENTER);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return;
    if (!m.getSource("me")) {
      m.addSource("me", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "me-radius-glow", type: "circle", source: "me",
        paint: { "circle-radius": ["interpolate", ["exponential", 2], ["zoom"], 10, 20, 16, 220], "circle-color": "#22d3ee", "circle-opacity": 0.08 } });
      m.addLayer({ id: "me-dot", type: "circle", source: "me",
        paint: { "circle-radius": 8, "circle-color": "#22d3ee", "circle-stroke-color": "#fff", "circle-stroke-width": 3 } });
    }
    if (!m.getSource("near-stops")) {
      m.addSource("near-stops", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "near-line", type: "line", source: "near-stops",
        paint: { "line-color": "#22d3ee", "line-width": 1.5, "line-dasharray": [2, 2], "line-opacity": 0.6 } });
      m.addLayer({ id: "near-pt", type: "circle", source: "near-stops",
        filter: ["==", ["geometry-type"], "Point"],
        paint: { "circle-radius": 5, "circle-color": "#fff", "circle-stroke-color": "#fb923c", "circle-stroke-width": 2 } });
    }
  }, [ready]);

  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    const me = m.getSource("me") as any; if (me) me.setData({ type: "FeatureCollection", features: [{
      type: "Feature", properties: {}, geometry: { type: "Point", coordinates: pos },
    }] });
    const ns = m.getSource("near-stops") as any;
    if (ns && nearby.data) {
      const features: any[] = [];
      nearby.data.forEach((s: any) => {
        features.push({ type: "Feature", properties: { name: s.name }, geometry: { type: "Point", coordinates: [s.lon, s.lat] } });
        features.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [pos, [s.lon, s.lat]] } });
      });
      ns.setData({ type: "FeatureCollection", features });
    }
    m.easeTo({ center: pos, zoom: 14 });
  }, [pos, nearby.data]);

  return (
    <div className="grid h-full" style={{ gridTemplateColumns: "340px 1fr" }}>
      <aside className="flex h-full min-h-0 flex-col border-r border-border bg-card/40">
        <div className="border-b border-border p-4">
          <div className="flex items-center gap-2">
            <Radar className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">Nearby Stops</h2>
          </div>
          <button onClick={locate} disabled={locating} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm hover:bg-secondary disabled:opacity-60">
            {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
            {locating ? "Locating…" : "Use My Location"}
          </button>
          {locationError && (
            <div className="mt-2 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{locationError}</span>
            </div>
          )}
          <div className="mt-3">
            <div className="mb-1.5 flex justify-between text-xs"><span className="uppercase tracking-wider text-muted-foreground">Walk radius</span><span className="font-mono">{radius} m</span></div>
            <input type="range" min={200} max={2000} step={100} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-primary" />
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {nearby.data?.filter((s: any) => s.distance_m <= radius).map((s: any) => (
            <div key={s.id} className="flex items-start gap-3 border-b border-border/60 px-4 py-3">
              <div className="mt-0.5 grid h-8 w-8 place-items-center rounded-full bg-accent/15 text-accent">
                <MapPin className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm">{s.name}</div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                  <Footprints className="h-3 w-3" /> {s.walk_min} min · {s.distance_m} m
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {s.lines.map((l: string) => <span key={l} className="rounded bg-secondary px-1.5 py-0.5 text-[10px]">{l}</span>)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </aside>
      <div className="relative h-full">
        <MapCanvas onReady={(m) => { mapRef.current = m; setReady(true); }} />
      </div>
    </div>
  );
}
