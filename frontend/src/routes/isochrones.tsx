import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Header } from "@/components/Header";
import { MapComponent } from "@/components/map/MapComponent";
import { NetworkLayer } from "@/components/map/NetworkLayer";
import { IsochroneLayer } from "@/components/map/IsochroneLayer";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { Stop } from "@/lib/casablanca-data";
import { Target, GitCompare } from "lucide-react";

export const Route = createFileRoute("/isochrones")({ component: IsochronesPage });

const DURATIONS = [10, 20, 30, 45] as const;

function IsochronesPage() {
  const stops = useQuery({ queryKey: ["stops"], queryFn: api.getStops });
  const routes = useQuery({ queryKey: ["routes"], queryFn: api.getRoutes });

  const [stopA, setStopA] = useState<Stop | null>(null);
  const [stopB, setStopB] = useState<Stop | null>(null);
  const [minutes, setMinutes] = useState<number>(20);
  const [compareMode, setCompareMode] = useState(false);

  const isoA = useQuery({
  queryKey: ["iso", stopA?.id, minutes],
  queryFn: () => api.getIsochrone(
    { id: stopA!.id, lat: stopA!.lat, lon: stopA!.lon },
    minutes
  ),
  enabled: !!stopA,
});

const isoB = useQuery({
  queryKey: ["iso", stopB?.id, minutes],
  queryFn: () => api.getIsochrone(
    { id: stopB!.id, lat: stopB!.lat, lon: stopB!.lon },
    minutes
  ),
  enabled: !!stopB && compareMode,
});

  const features: { id: string; feature: GeoJSON.Feature; color: string }[] = [];
  if (isoA.data) features.push({ id: "A", feature: isoA.data as GeoJSON.Feature, color: "#22c55e" });
if (compareMode && isoB.data) features.push({ id: "B", feature: isoB.data as GeoJSON.Feature, color: "#a855f7" });
  const handleStopClick = (s: Stop) => {
    if (compareMode && stopA && !stopB) setStopB(s);
    else { setStopA(s); setStopB(null); }
  };

  return (
    <AppShell>
      <Header title="Isochrones" subtitle="Zones d'accessibilité depuis un arrêt" />
      <main className="flex-1 relative">
        <MapComponent>
          {(map) => (
            <>
              <NetworkLayer map={map} routes={routes.data ?? []} stops={stops.data ?? []} onStopClick={handleStopClick} />
              <IsochroneLayer map={map} features={features} />
            </>
          )}
        </MapComponent>

        {/* Controls */}
        <Card className="absolute top-4 left-4 z-10 w-[320px] p-5 bg-card/95 backdrop-blur shadow-lg">
          <div className="flex items-center gap-2 mb-3">
            <div className="size-8 rounded-md bg-access grid place-items-center text-white">
              <Target className="size-4" />
            </div>
            <div>
              <div className="text-sm font-semibold">Accessibilité</div>
              <div className="text-[11px] text-muted-foreground">Cliquez un arrêt sur la carte</div>
            </div>
          </div>

          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Durée</div>
          <div className="grid grid-cols-4 gap-1.5">
            {DURATIONS.map((d) => (
              <Button
                key={d}
                size="sm"
                variant={minutes === d ? "default" : "outline"}
                onClick={() => setMinutes(d)}
              >
                {d}m
              </Button>
            ))}
          </div>

          <div className="mt-4 pt-4 border-t flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GitCompare className="size-4 text-muted-foreground" />
              <span className="text-sm">Comparer 2 arrêts</span>
            </div>
            <Switch checked={compareMode} onCheckedChange={(v) => { setCompareMode(v); if (!v) setStopB(null); }} />
          </div>

          <div className="mt-4 space-y-2">
            <SelectionRow label="Arrêt A" stop={stopA} color="oklch(0.65 0.18 152)" onClear={() => setStopA(null)} />
            {compareMode && (
              <SelectionRow label="Arrêt B" stop={stopB} color="oklch(0.6 0.2 290)" onClear={() => setStopB(null)} />
            )}
          </div>

          {!stopA && (
            <div className="mt-4 text-xs text-muted-foreground bg-muted rounded-md p-2.5">
              💡 Cliquez un arrêt sur la carte pour voir la zone atteignable en {minutes} minutes.
            </div>
          )}
        </Card>

        {/* Legend */}
        <Card className="absolute bottom-4 left-4 z-10 p-3 bg-card/95 backdrop-blur shadow-lg">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">Légende</div>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-2"><span className="size-3 rounded-sm" style={{ background: "oklch(0.65 0.18 152 / 0.4)", border: "1.5px solid oklch(0.65 0.18 152)" }} /> Arrêt A</div>
            {compareMode && <div className="flex items-center gap-2"><span className="size-3 rounded-sm" style={{ background: "oklch(0.6 0.2 290 / 0.4)", border: "1.5px solid oklch(0.6 0.2 290)" }} /> Arrêt B</div>}
          </div>
        </Card>
      </main>
    </AppShell>
  );
}

function SelectionRow({ label, stop, color, onClear }: { label: string; stop: Stop | null; color: string; onClear: () => void }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="size-2.5 rounded-full shrink-0" style={{ background: color }} />
      <span className="text-muted-foreground w-12 shrink-0">{label}</span>
      <span className="flex-1 truncate font-medium">{stop?.name ?? "—"}</span>
      {stop && (
        <button onClick={onClear} className="text-muted-foreground hover:text-foreground">×</button>
      )}
    </div>
  );
}
