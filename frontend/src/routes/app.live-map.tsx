import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Map as MLMap } from "maplibre-gl";
import maplibregl from "maplibre-gl";
import { MapCanvas } from "@/components/map-canvas";
import { SearchBar } from "@/components/search-bar";
import { api } from "@/lib/api";
import { Layers, MapPin, Route as RouteIcon, Bus, RefreshCw, TrainFront, AlertTriangle, ChevronRight, PanelRightOpen, PanelRightClose } from "lucide-react";

export const Route = createFileRoute("/app/live-map")({ component: LiveMap });

// Palette de couleurs distinctes pour les trajets (jaune, bleu, cyan, violet, orange, vert, rose...)
// Utilisée à la place d'une éventuelle propriété "color" manquante/invalide côté backend,
// qui fait retomber MapLibre sur du noir par défaut.
const ROUTE_PALETTE = [
  "#fde047", // jaune
  "#93c5fd", // bleu clair
  "#67e8f9", // cyan clair
  "#c4b5fd", // violet clair
  "#fdba74", // orange clair
  "#6ee7b7", // vert clair
  "#f9a8d4", // rose clair
  "#fca5a5", // rouge clair
  "#7dd3fc", // bleu ciel
  "#fef08a", // jaune pâle
];

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function colorForFeature(props: Record<string, any> | null | undefined, index: number): string {
  const key =
    props?.route_id ?? props?.id ?? props?.short_name ?? props?.route_short_name ?? props?.name ?? props?.ref ?? String(index);
  return ROUTE_PALETTE[hashString(String(key)) % ROUTE_PALETTE.length];
}

// Réinjecte une couleur garantie (jamais noire) sur chaque trajet du GeoJSON réseau.
function colorizeNetwork(data: any) {
  if (!data?.features) return data;
  return {
    ...data,
    features: data.features.map((f: any, i: number) => ({
      ...f,
      properties: { ...f.properties, color: colorForFeature(f.properties, i) },
    })),
  };
}

function LiveMap() {
  const mapRef = useRef<MLMap | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);
  const [layers, setLayers] = useState({ routes: true, stops: true, vehicles: true });
  const [selectedStopId, setSelectedStopId] = useState<string>("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const network = useQuery({ queryKey: ["network-geo"], queryFn: api.networkGeoJSON });
  const stops = useQuery({ queryKey: ["stops"], queryFn: api.stops });
  const vehicles = useQuery({ queryKey: ["vehicles"], queryFn: api.vehicles, refetchInterval: 10000 });

  const isLoading = network.isLoading || stops.isLoading || vehicles.isLoading;
  const hasError = network.isError || stops.isError || vehicles.isError;
  const vehicleCount = vehicles.data?.length ?? 0;

  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return;

    if (network.data && !m.getSource("routes-src")) {
      m.addSource("routes-src", { type: "geojson", data: colorizeNetwork(network.data) as any });
      m.addLayer({ id: "routes-glow", type: "line", source: "routes-src",
        paint: { "line-color": ["get", "color"], "line-width": 7, "line-opacity": 0.25, "line-blur": 3 } });
      m.addLayer({ id: "routes-line", type: "line", source: "routes-src",
        paint: { "line-color": ["get", "color"], "line-width": 3 },
        layout: { "line-cap": "round", "line-join": "round" } });
    }
    if (stops.data && !m.getSource("stops-src")) {
      m.addSource("stops-src", { type: "geojson", data: { type: "FeatureCollection",
        features: stops.data.map((s) => ({ type: "Feature", properties: { name: s.name, id: s.id, type: s.type, lines: s.lines.join(", "), lat: s.lat, lon: s.lon },
          geometry: { type: "Point", coordinates: [s.lon, s.lat] } })) } });
      m.addLayer({ id: "stops-icon", type: "circle", source: "stops-src",
        paint: {
          "circle-radius": 5,
          "circle-color": ["case", ["==", ["get", "type"], "tram"], "#22d3ee", ["==", ["get", "type"], "bus"], "#fb923c", "#a78bfa"],
          "circle-stroke-color": "#0f172a",
          "circle-stroke-width": 1.5,
        } });
      m.addLayer({ id: "stops-label", type: "symbol", source: "stops-src",
        layout: {
          "text-field": ["get", "name"],
          "text-size": 11,
          "text-offset": [0, 1.1],
          "text-allow-overlap": false,
        },
        paint: { "text-color": "#e2e8f0", "text-halo-color": "#0b1220", "text-halo-width": 1 } });
      // Selected stop highlight halo
      m.addLayer({ id: "stops-selected-halo", type: "circle", source: "stops-src",
        filter: ["==", ["get", "id"], ""],
        paint: { "circle-radius": 20, "circle-color": "#22d3ee", "circle-opacity": 0.35, "circle-blur": 0.4 } });
      m.addLayer({ id: "stops-selected-ring", type: "circle", source: "stops-src",
        filter: ["==", ["get", "id"], ""],
        paint: { "circle-radius": 12, "circle-color": "transparent", "circle-stroke-color": "#22d3ee", "circle-stroke-width": 2.5 } });

      m.on("click", "stops-icon", (e) => {
        const f = e.features?.[0]; if (!f) return;
        const p = f.properties as any;
        selectStop(p.id, p.lon, p.lat, p.name, p.lines);
      });
      m.on("mouseenter", "stops-icon", () => { m.getCanvas().style.cursor = "pointer"; });
      m.on("mouseleave", "stops-icon", () => { m.getCanvas().style.cursor = ""; });

      // Click on empty map area clears selection
      m.on("click", (e) => {
        const features = m.queryRenderedFeatures(e.point, { layers: ["stops-icon", "vehicles-icon"] });
        if (features.length === 0) clearSelection();
      });
    }
    if (!m.getSource("vehicles-src")) {
      m.addSource("vehicles-src", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "vehicles-halo", type: "circle", source: "vehicles-src",
        paint: { "circle-radius": 14, "circle-color": ["case", ["==", ["get", "type"], "tram"], "#22d3ee", "#fb923c"], "circle-opacity": 0.18, "circle-blur": 0.5 } });
      m.addLayer({ id: "vehicles-icon", type: "circle", source: "vehicles-src",
        paint: {
          "circle-radius": 7,
          "circle-color": ["case", ["==", ["get", "type"], "tram"], "#22d3ee", "#fb923c"],
          "circle-stroke-color": "#0f172a",
          "circle-stroke-width": 1.5,
        } });
      m.on("click", "vehicles-icon", (e) => {
        const f = e.features?.[0]; if (!f) return;
        const p = f.properties as any;
        popupRef.current?.remove();
        popupRef.current = new maplibregl.Popup({ offset: 14, closeButton: false })
          .setLngLat((f.geometry as any).coordinates)
          .setHTML(`<div style="font-size:12px"><div style="font-weight:600">${p.id}</div><div style="opacity:.7">Line ${p.route} · ${p.speed} km/h</div><div style="opacity:.7">${p.status}</div></div>`)
          .addTo(m);
      });
      m.on("mouseenter", "vehicles-icon", () => { m.getCanvas().style.cursor = "pointer"; });
      m.on("mouseleave", "vehicles-icon", () => { m.getCanvas().style.cursor = ""; });

      // La source vient juste d'être créée : si les véhicules ont déjà été
      // récupérés avant que la carte soit prête, on pousse les données tout
      // de suite au lieu d'attendre le prochain refetch.
      if (vehicles.data) {
        (m.getSource("vehicles-src") as any).setData({
          type: "FeatureCollection",
          features: vehicles.data.map((v) => ({
            type: "Feature",
            properties: { type: v.type, route: v.route_short, id: v.id, bearing: v.bearing, speed: v.speed, status: v.status.replace("_", " ") },
            geometry: { type: "Point", coordinates: [v.lon, v.lat] },
          })),
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, network.data, stops.data]);

  function selectStop(id: string, lon: number, lat: number, name: string, lines: string) {
    const m = mapRef.current; if (!m) return;
    setSelectedStopId(id);
    if (m.getLayer("stops-selected-halo")) m.setFilter("stops-selected-halo", ["==", ["get", "id"], id]);
    if (m.getLayer("stops-selected-ring")) m.setFilter("stops-selected-ring", ["==", ["get", "id"], id]);
    // Dim others
    if (m.getLayer("stops-icon")) m.setPaintProperty("stops-icon", "circle-opacity",
      ["case", ["==", ["get", "id"], id], 1, 0.25]);
    m.flyTo({ center: [lon, lat], zoom: 15, duration: 700 });
    popupRef.current?.remove();
    popupRef.current = new maplibregl.Popup({ offset: 16, closeButton: true })
      .setLngLat([lon, lat])
      .setHTML(`<div style="font-size:12px;min-width:140px"><div style="font-weight:600;font-size:13px">${name}</div><div style="opacity:.7;margin-top:2px">Lines: ${lines || "—"}</div><div style="opacity:.5;margin-top:2px;font-family:ui-monospace,monospace;font-size:10px">${id}</div></div>`)
      .addTo(m);
    popupRef.current.on("close", () => clearSelection());
  }
  function clearSelection() {
    const m = mapRef.current; if (!m) return;
    setSelectedStopId("");
    if (m.getLayer("stops-selected-halo")) m.setFilter("stops-selected-halo", ["==", ["get", "id"], ""]);
    if (m.getLayer("stops-selected-ring")) m.setFilter("stops-selected-ring", ["==", ["get", "id"], ""]);
    if (m.getLayer("stops-icon")) m.setPaintProperty("stops-icon", "circle-opacity", 1);
    popupRef.current?.remove();
    popupRef.current = null;
  }

  // IMPORTANT: on ajoute `ready` aux dépendances. Sans ça, si `vehicles.data`
  // arrive AVANT que la carte/le style soient prêts, "vehicles-src" n'existe
  // pas encore -> ce setData ne fait rien, et si l'API renvoie ensuite la même
  // référence d'array à chaque refetch, l'effet ne se redéclenche jamais :
  // les véhicules ne s'affichent plus du tout. En dépendant aussi de `ready`,
  // on retente dès que la source existe.
  useEffect(() => {
    const m = mapRef.current; if (!m || !ready || !vehicles.data) return;
    const src = m.getSource("vehicles-src") as any;
    if (!src) return;
    src.setData({ type: "FeatureCollection", features: vehicles.data.map((v) => ({
      type: "Feature",
      properties: { type: v.type, route: v.route_short, id: v.id, bearing: v.bearing, speed: v.speed, status: v.status.replace("_", " ") },
      geometry: { type: "Point", coordinates: [v.lon, v.lat] },
    })) });
  }, [vehicles.data, ready]);

  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return;
    const set = (id: string, v: boolean) => { if (m.getLayer(id)) m.setLayoutProperty(id, "visibility", v ? "visible" : "none"); };
    set("routes-glow", layers.routes); set("routes-line", layers.routes);
    set("stops-icon", layers.stops); set("stops-label", layers.stops);
    set("stops-selected-halo", layers.stops); set("stops-selected-ring", layers.stops);
    set("vehicles-halo", layers.vehicles); set("vehicles-icon", layers.vehicles);
  }, [layers, ready]);

  const tramCount = (vehicles.data ?? []).filter((v) => v.type === "tram").length;
  const busCount = (vehicles.data ?? []).filter((v) => v.type === "bus").length;
  const refreshData = () => {
    void queryClient.invalidateQueries({ queryKey: ["network-geo"] });
    void queryClient.invalidateQueries({ queryKey: ["stops"] });
    void queryClient.invalidateQueries({ queryKey: ["vehicles"] });
  };

  return (
    <div className="relative flex h-full min-h-0 w-full overflow-hidden">
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <MapCanvas onReady={(m) => { mapRef.current = m; setReady(true); }} />

        {isLoading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/65 backdrop-blur-sm">
            <div className="rounded-lg border border-border bg-card px-4 py-3 text-sm shadow-lg">Loading live transit data…</div>
          </div>
        )}
        {hasError && !isLoading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/65 backdrop-blur-sm">
            <div className="max-w-sm rounded-lg border border-border bg-card p-4 text-center shadow-lg">
              <AlertTriangle className="mx-auto h-5 w-5 text-warning" />
              <p className="mt-2 text-sm font-medium">Unable to load the live network right now.</p>
              <p className="mt-1 text-xs text-muted-foreground">The app will keep using cached or fallback data where available.</p>
              <button onClick={refreshData} className="mt-3 rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground">Retry</button>
            </div>
          </div>
        )}
        {!isLoading && !hasError && vehicleCount === 0 && (
          <div className="absolute inset-x-4 top-4 z-20 flex justify-center">
            <div className="rounded-md border border-border bg-card px-3 py-2 text-xs text-muted-foreground">No live vehicles are reporting at the moment.</div>
          </div>
        )}

        <div className="absolute left-4 top-4 z-10 flex items-start gap-3">
          <SearchBar
            width="w-[320px]"
            placeholder="Search a stop or route…"
            onPickStop={(s) => selectStop(s.id, s.lon, s.lat, s.name, s.lines.join(", "))}
            onPickRoute={(r) => {
              const m = mapRef.current; if (!m) return;
              const xs = r.geometry.map((p) => p[0]); const ys = r.geometry.map((p) => p[1]);
              m.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 80, duration: 800 });
            }}
          />
        </div>

        <div className="pointer-events-auto absolute right-4 top-4 z-10 flex items-center gap-3 rounded-lg border border-border bg-card/95 px-3 py-2 backdrop-blur">
          <RefreshCw className={`h-3.5 w-3.5 text-success ${vehicles.isFetching ? "animate-spin" : ""}`} />
          <span className="text-xs"><span className="text-muted-foreground">Live</span> · {vehicleCount} vehicles</span>
          <span className="flex items-center gap-1 border-l border-border pl-3 text-xs"><TrainFront className="h-3 w-3 text-tram" /> {tramCount}</span>
          <span className="flex items-center gap-1 text-xs"><Bus className="h-3 w-3 text-bus" /> {busCount}</span>
        </div>

        {selectedStopId && (
          <div className="absolute bottom-4 left-4 z-10 rounded-lg border border-border bg-card/95 px-3 py-2 text-xs text-muted-foreground backdrop-blur">
            Click the map to clear selection
          </div>
        )}
      </div>

      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          className="absolute right-3 top-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card/95 text-muted-foreground shadow-lg backdrop-blur transition hover:text-foreground"
          aria-label="Open layers panel"
        >
          <PanelRightOpen className="h-4 w-4" />
        </button>
      )}

      <aside className={`relative z-10 flex h-full shrink-0 border-l border-border bg-card/95 backdrop-blur transition-all duration-300 ${sidebarOpen ? (sidebarCollapsed ? "w-full lg:w-16" : "w-full lg:w-[340px]") : "hidden"}`}>
        <div className={`flex h-full min-h-0 w-full flex-col ${sidebarCollapsed ? "items-center px-2 py-3" : "px-3 py-3"}`}>
          <div className={`flex items-center ${sidebarCollapsed ? "justify-center" : "justify-between"}`}>
            {!sidebarCollapsed && (
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-semibold">Layers</span>
              </div>
            )}
            <button
              onClick={() => setSidebarCollapsed((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition hover:bg-secondary hover:text-foreground"
              aria-label={sidebarCollapsed ? "Expand layers panel" : "Collapse layers panel"}
            >
              {sidebarCollapsed ? <PanelRightClose className="h-4 w-4" /> : <PanelRightClose className="h-4 w-4" />}
            </button>
            {!sidebarCollapsed && (
              <button
                onClick={() => setSidebarOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                aria-label="Close layers panel"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>

          {sidebarCollapsed ? (
            <div className="mt-3 flex flex-col items-center gap-2">
              <button onClick={() => setSidebarCollapsed(false)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-muted-foreground" aria-label="Open layers panel">
                <Layers className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
              <div className="rounded-xl border border-border bg-secondary/30 p-3">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Visibility</span>
                  <span>{Object.values(layers).filter(Boolean).length}/3</span>
                </div>
              </div>
              <LayerToggle icon={<RouteIcon className="h-3.5 w-3.5" />} label="Routes" v={layers.routes} onChange={(v) => setLayers((s) => ({ ...s, routes: v }))} />
              <LayerToggle icon={<MapPin className="h-3.5 w-3.5" />} label="Stops" v={layers.stops} onChange={(v) => setLayers((s) => ({ ...s, stops: v }))} />
              <LayerToggle icon={<Bus className="h-3.5 w-3.5" />} label="Vehicles" v={layers.vehicles} onChange={(v) => setLayers((s) => ({ ...s, vehicles: v }))} />
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function LayerToggle({ icon, label, v, onChange }: { icon: React.ReactNode; label: string; v: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background/70 px-3 py-2.5 text-sm transition hover:bg-secondary/70">
      <span className="flex items-center gap-2 text-foreground">{icon}{label}</span>
      <input type="checkbox" checked={v} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-primary" />
    </label>
  );
}
