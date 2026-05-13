import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Header } from "@/components/Header";
import { MapComponent } from "@/components/map/MapComponent";
import { NetworkLayer } from "@/components/map/NetworkLayer";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Stop } from "@/lib/casablanca-data";
import { Bus, TramFront, X } from "lucide-react";

export const Route = createFileRoute("/network")({ component: NetworkPage });

function NetworkPage() {
  const stops = useQuery({ queryKey: ["stops"], queryFn: api.getStops });
  const routes = useQuery({ queryKey: ["routes"], queryFn: api.getRoutes });
  const [selectedStop, setSelectedStop] = useState<Stop | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);

  const allRoutes = routes.data ?? [];
  const allStops = stops.data ?? [];

  return (
    <AppShell>
      <Header title="Réseau de transport" subtitle="Lignes bus & tramway de Casablanca" />
      <main className="flex-1 relative">
        <MapComponent>
          {(map) => (
            <NetworkLayer
              map={map}
              routes={allRoutes}
              stops={allStops}
              highlightRouteId={highlight}
              onStopClick={setSelectedStop}
              onRouteClick={(id) => setHighlight((cur) => (cur === id ? null : id))}
            />
          )}
        </MapComponent>

        {/* Lines panel */}
        <Card className="absolute top-4 left-4 z-10 w-[280px] p-4 bg-card/95 backdrop-blur shadow-lg max-h-[calc(100vh-8rem)] overflow-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-semibold">Lignes</div>
            {highlight && (
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setHighlight(null)}>
                Réinitialiser
              </Button>
            )}
          </div>
          <div className="space-y-1.5">
            {allRoutes.map((r) => {
              const active = highlight === r.id;
              const Icon = r.type === "tram" ? TramFront : Bus;
              return (
                <button
                  key={r.id}
                  onClick={() => setHighlight((cur) => (cur === r.id ? null : r.id))}
                  className={`w-full text-left flex items-center gap-3 px-2.5 py-2 rounded-md transition-colors ${
                    active ? "bg-accent" : "hover:bg-accent/50"
                  }`}
                >
                  <div className="size-7 rounded grid place-items-center text-white" style={{ backgroundColor: r.color }}>
                    <Icon className="size-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{r.name}</div>
                    <div className="text-[11px] text-muted-foreground capitalize">{r.type}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Stop info */}
        {selectedStop && (
          <Card className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-[340px] z-10 p-4 bg-card/95 backdrop-blur shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-muted-foreground">Arrêt</div>
                <div className="text-base font-semibold">{selectedStop.name}</div>
              </div>
              <button onClick={() => setSelectedStop(null)} className="text-muted-foreground hover:text-foreground">
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-3">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">Lignes desservies</div>
              <div className="flex flex-wrap gap-1.5">
                {selectedStop.lines.map((id) => {
                  const r = allRoutes.find((x) => x.id === id);
                  return (
                    <Badge key={id} style={{ backgroundColor: r?.color, color: "white" }} className="border-0">
                      {r?.name ?? id}
                    </Badge>
                  );
                })}
              </div>
            </div>
            <div className="mt-3 pt-3 border-t">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">Prochains passages</div>
              <ul className="text-sm space-y-1">
                <li className="flex justify-between"><span>Direction Centre</span><span className="text-muted-foreground">3 min</span></li>
                <li className="flex justify-between"><span>Direction Centre</span><span className="text-muted-foreground">11 min</span></li>
                <li className="flex justify-between"><span>Terminus</span><span className="text-muted-foreground">18 min</span></li>
              </ul>
            </div>
          </Card>
        )}
      </main>
    </AppShell>
  );
}
