import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { Map as MLMap } from "maplibre-gl";
import { MapCanvas } from "@/components/map-canvas";
import { api } from "@/lib/api";
import { MapPin, ArrowRight, Footprints, Clock, Repeat, TrainFront, Bus, Search, Flag, CircleDot } from "lucide-react";

export const Route = createFileRoute("/app/journey")({ component: JourneyPage });

function JourneyPage() {
  const mapRef = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
  const [origin, setOrigin] = useState("Casa Port");
  const [destination, setDestination] = useState("Sidi Moumen");

  const originSuggestions = useQuery({
    queryKey: ["journey-search", origin],
    queryFn: () => api.search(origin),
    enabled: origin.trim().length >= 1,
  });
  const destinationSuggestions = useQuery({
    queryKey: ["journey-search", destination],
    queryFn: () => api.search(destination),
    enabled: destination.trim().length >= 1,
  });

  // Uniquement les arrêts (stops) dans les suggestions : on ne propose plus
  // les lignes/trajets, seulement des noms de lieux/arrêts.
  const originItems = useMemo(() => {
    const q = origin.trim().toLowerCase();
    const stops = (originSuggestions.data?.stops ?? []).filter((s) => s.name.toLowerCase().includes(q)).slice(0, 8);
    return stops.map((s) => ({ value: s.name, label: s.name, hint: s.lines.join(", ") }));
  }, [origin, originSuggestions.data]);

  const destinationItems = useMemo(() => {
    const q = destination.trim().toLowerCase();
    const stops = (destinationSuggestions.data?.stops ?? []).filter((s) => s.name.toLowerCase().includes(q)).slice(0, 8);
    return stops.map((s) => ({ value: s.name, label: s.name, hint: s.lines.join(", ") }));
  }, [destination, destinationSuggestions.data]);

  const plan = useMutation({ mutationFn: () => api.journey(origin, destination) });
  const [openField, setOpenField] = useState<"origin" | "destination" | null>(null);

  const closeSuggestions = useCallback(() => setOpenField(null), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSuggestions();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeSuggestions]);

  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return;
    if (!m.getSource("journey")) {
      m.addSource("journey", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      // Walking: dashed, lighter
      m.addLayer({ id: "journey-walk-bg", type: "line", source: "journey",
        filter: ["==", ["get", "mode"], "walk"],
        paint: { "line-color": "#94a3b8", "line-width": 6, "line-opacity": 0.15 } });
      m.addLayer({ id: "journey-walk", type: "line", source: "journey",
        filter: ["==", ["get", "mode"], "walk"],
        paint: { "line-color": "#cbd5e1", "line-width": 3, "line-dasharray": [1.2, 1.8] },
        layout: { "line-cap": "round", "line-join": "round" } });
      // Transit: colored, thick with glow
      m.addLayer({ id: "journey-transit-glow", type: "line", source: "journey",
        filter: ["==", ["get", "mode"], "transit"],
        paint: { "line-color": ["get", "color"], "line-width": 14, "line-opacity": 0.3, "line-blur": 4 } });
      m.addLayer({ id: "journey-transit", type: "line", source: "journey",
        filter: ["==", ["get", "mode"], "transit"],
        paint: { "line-color": ["get", "color"], "line-width": 6 },
        layout: { "line-cap": "round", "line-join": "round" } });
    }
    // Intermediate stops along transit legs
    if (!m.getSource("journey-stops")) {
      m.addSource("journey-stops", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "journey-stops-c", type: "circle", source: "journey-stops",
        paint: {
          "circle-radius": 4,
          "circle-color": "#0b1220",
          "circle-stroke-color": ["get", "color"],
          "circle-stroke-width": 2.5,
        } });
    }
    // Endpoints: boarding (A), transfer, destination (B)
    if (!m.getSource("journey-pts")) {
      m.addSource("journey-pts", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "journey-pts-halo", type: "circle", source: "journey-pts",
        paint: {
          "circle-radius": 14,
          "circle-color": ["match", ["get", "kind"], "origin", "#22c55e", "destination", "#ef4444", "#a78bfa"],
          "circle-opacity": 0.25, "circle-blur": 0.3,
        } });
      m.addLayer({ id: "journey-pts-c", type: "circle", source: "journey-pts",
        paint: {
          "circle-radius": 8,
          "circle-color": "#fff",
          "circle-stroke-color": ["match", ["get", "kind"], "origin", "#22c55e", "destination", "#ef4444", "#a78bfa"],
          "circle-stroke-width": 3,
        } });
      m.addLayer({ id: "journey-pts-label", type: "symbol", source: "journey-pts",
        layout: { "text-field": ["get", "label"], "text-size": 11, "text-offset": [0, 1.4], "text-font": ["Open Sans Bold"], "text-allow-overlap": false },
        paint: { "text-color": "#fff", "text-halo-color": "#0b1220", "text-halo-width": 1.5 } });
    }
  }, [ready]);

  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    const src = m.getSource("journey") as any;
    const srcStops = m.getSource("journey-stops") as any;
    const srcPts = m.getSource("journey-pts") as any;
    if (!src || !srcPts || !srcStops) return;
    if (!plan.data) {
      src.setData({ type: "FeatureCollection", features: [] });
      srcStops.setData({ type: "FeatureCollection", features: [] });
      srcPts.setData({ type: "FeatureCollection", features: [] });
      return;
    }
    src.setData({
      type: "FeatureCollection",
      features: plan.data.legs.map((l: any) => ({
        type: "Feature", properties: { mode: l.mode, color: l.color ?? "#22d3ee" },
        geometry: { type: "LineString", coordinates: l.geometry },
      })),
    });
    // Intermediate stop dots for transit legs
    const stopFeatures: any[] = [];
    plan.data.legs.forEach((l: any) => {
      if (l.mode !== "transit") return;
      l.geometry.forEach((c: [number, number]) => {
        stopFeatures.push({ type: "Feature", properties: { color: l.color ?? "#22d3ee" }, geometry: { type: "Point", coordinates: c } });
      });
    });
    srcStops.setData({ type: "FeatureCollection", features: stopFeatures });

    // Endpoints: boarding/transfer/destination
    const transitLegs = plan.data.legs.filter((l: any) => l.mode === "transit");
    const endpoints: any[] = [];
    const first = plan.data.legs[0];
    const last = plan.data.legs[plan.data.legs.length - 1];
    endpoints.push({ type: "Feature", properties: { kind: "origin", label: "A · " + first.from }, geometry: { type: "Point", coordinates: first.geometry[0] } });
    transitLegs.forEach((l: any, i: number) => {
      if (i < transitLegs.length - 1) {
        const c = l.geometry[l.geometry.length - 1];
        endpoints.push({ type: "Feature", properties: { kind: "transfer", label: "Transfer · " + l.to }, geometry: { type: "Point", coordinates: c } });
      }
    });
    endpoints.push({ type: "Feature", properties: { kind: "destination", label: "B · " + last.to }, geometry: { type: "Point", coordinates: last.geometry[last.geometry.length - 1] } });
    srcPts.setData({ type: "FeatureCollection", features: endpoints });

    const all = plan.data.legs.flatMap((l: any) => l.geometry);
    const xs = all.map((p: any) => p[0]); const ys = all.map((p: any) => p[1]);
    m.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 120, duration: 900 });
  }, [plan.data]);

  return (
    <div className="relative h-full">
      <MapCanvas onReady={(m) => { mapRef.current = m; setReady(true); }} />

      <div className="absolute left-1/2 top-4 z-10 w-[min(720px,calc(100%-2rem))] -translate-x-1/2 rounded-xl border border-border bg-card/95 p-3 shadow-2xl backdrop-blur">
        <div className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2">
          <Field
            icon={<MapPin className="h-3.5 w-3.5 text-success" />}
            value={origin}
            onChange={setOrigin}
            placeholder="Origin"
            suggestions={originItems}
            showSuggestions={openField === "origin" && origin.trim().length > 0}
            onSelectSuggestion={(value) => {
              setOrigin(value);
              closeSuggestions();
            }}
            onFocus={() => setOpenField("origin")}
            onBlur={() => setTimeout(() => {
              if (document.activeElement?.closest("[data-field='origin']") === null) {
                closeSuggestions();
              }
            }, 0)}
            fieldName="origin"
          />
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
          <Field
            icon={<MapPin className="h-3.5 w-3.5 text-destructive" />}
            value={destination}
            onChange={setDestination}
            placeholder="Destination"
            suggestions={destinationItems}
            showSuggestions={openField === "destination" && destination.trim().length > 0}
            onSelectSuggestion={(value) => {
              setDestination(value);
              closeSuggestions();
            }}
            onFocus={() => setOpenField("destination")}
            onBlur={() => setTimeout(() => {
              if (document.activeElement?.closest("[data-field='destination']") === null) {
                closeSuggestions();
              }
            }, 0)}
            fieldName="destination"
          />
          <button onClick={() => plan.mutate()} disabled={plan.isPending}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
            <Search className="h-3.5 w-3.5" /> {plan.isPending ? "Planning..." : "Plan"}
          </button>
        </div>
      </div>

      {plan.data && (
        <div className="absolute bottom-4 left-4 z-10 w-[min(440px,calc(100%-2rem))] overflow-hidden rounded-xl border border-border bg-card/95 shadow-2xl backdrop-blur">
          <div className="grid grid-cols-3 border-b border-border">
            <Metric icon={<Clock className="h-3.5 w-3.5" />} label="Total" value={`${plan.data.duration_min} min`} />
            <Metric icon={<Clock className="h-3.5 w-3.5" />} label="Total" value={`${plan.data.duration_min ?? "?"} min`} />
            <Metric icon={<Repeat className="h-3.5 w-3.5" />} label="Transfers" value={(plan.data.transfers ?? 0).toString()} />
            <Metric icon={<Footprints className="h-3.5 w-3.5" />} label="Walk" value={`${plan.data.walk_min ?? "?"} min`} />
            <Metric icon={<Footprints className="h-3.5 w-3.5" />} label="Walk" value={`${plan.data.walk_min} min`} />
          </div>
          <ol className="max-h-72 overflow-y-auto">
            {plan.data.legs.map((l: any, i: number) => {
              const isFirst = i === 0;
              const isLast = i === plan.data.legs.length - 1;
              return (
                <li key={i} className="flex items-start gap-3 border-b border-border/60 px-4 py-3 last:border-b-0">
                  <div className="mt-0.5 grid h-7 w-7 place-items-center rounded-md"
                       style={{ backgroundColor: l.mode === "walk" ? "rgba(148,163,184,0.15)" : (l.color ?? "#22d3ee") + "22" }}>
                    {l.mode === "walk" ? <Footprints className="h-4 w-4 text-muted-foreground" />
                      : l.route_type === "tram" ? <TrainFront className="h-4 w-4" style={{ color: l.color }} />
                      : <Bus className="h-4 w-4" style={{ color: l.color }} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    {l.mode === "transit" ? (
                      <div className="flex items-center gap-2">
                        <span className="rounded px-1.5 py-0.5 text-xs font-bold" style={{ backgroundColor: l.color + "22", color: l.color }}>{l.route}</span>
                        <span className="truncate text-sm">{l.from} → {l.to}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Footprints className="h-3 w-3" />
                        <span className="truncate">Walk {l.from} → {l.to}</span>
                      </div>
                    )}
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{l.duration_min} min</span>
                      {isFirst && <span className="inline-flex items-center gap-1 text-success"><CircleDot className="h-3 w-3" />Boarding</span>}
                      {isLast && <span className="inline-flex items-center gap-1 text-destructive"><Flag className="h-3 w-3" />Destination</span>}
                      {l.mode === "transit" && !isLast && i < plan.data.legs.length - 1 && (
                        <span className="inline-flex items-center gap-1 text-accent"><Repeat className="h-3 w-3" />Transfer ahead</span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Legend */}
      {plan.data && (
        <div className="absolute right-4 bottom-4 z-10 rounded-lg border border-border bg-card/95 p-3 text-xs backdrop-blur">
          <div className="mb-1.5 font-medium text-muted-foreground">Legend</div>
          <div className="flex items-center gap-2"><span className="inline-block h-0.5 w-6 rounded bg-tram" /> Tram / Bus segment</div>
          <div className="mt-1 flex items-center gap-2"><span className="inline-block h-0.5 w-6 rounded border-t-2 border-dashed border-muted-foreground" /> Walking segment</div>
          <div className="mt-1 flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full border-2 border-success" /> Boarding</div>
          <div className="mt-1 flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full border-2 border-accent" /> Transfer</div>
          <div className="mt-1 flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full border-2 border-destructive" /> Destination</div>
        </div>
      )}

      {plan.isError && (
        <div className="absolute left-1/2 top-20 z-10 -translate-x-1/2 rounded-md border border-destructive/40 bg-card/95 px-4 py-2 text-sm text-destructive shadow-xl">
          {plan.error instanceof Error ? plan.error.message : "Impossible de calculer un itinéraire"}
        </div>
      )}
    </div>
  );
}

function Field({
  icon,
  value,
  onChange,
  placeholder,
  suggestions,
  showSuggestions,
  onSelectSuggestion,
  onFocus,
  onBlur,
  fieldName,
}: {
  icon: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  suggestions?: Array<{ value: string; label: string; hint: string }>;
  showSuggestions?: boolean;
  onSelectSuggestion?: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  fieldName: string;
}) {
  return (
    <div className="relative" data-field={fieldName}>
      <label className="flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-2">
        {icon}
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </label>
      {showSuggestions && suggestions && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-md border border-border bg-card shadow-2xl transition-all duration-150 animate-in fade-in-0 zoom-in-95">
          {suggestions.slice(0, 6).map((s, index) => (
            <button key={`${s.label}-${s.hint}-${index}`} type="button" onClick={() => onSelectSuggestion?.(s.value)} className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-secondary/70">
              <span>
                <span className="block truncate">{s.label}</span>
                <span className="text-xs text-muted-foreground">{s.hint}</span>
              </span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Select</span>
            </button>
          ))}
        </div>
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
