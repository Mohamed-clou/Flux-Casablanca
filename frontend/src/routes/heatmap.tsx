import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Header } from "@/components/Header";
import { MapComponent } from "@/components/map/MapComponent";
import { HeatmapOverlay } from "@/components/map/HeatmapOverlay";
import { api } from "@/lib/api";
import { generateHeatmap } from "@/lib/casablanca-data";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/heatmap")({ component: HeatmapPage });

const LEGEND = [
  { color: "rgb(103,169,207)", label: "Faible" },
  { color: "rgb(209,229,240)", label: "Modéré" },
  { color: "rgb(253,219,199)", label: "Élevé" },
  { color: "rgb(239,138,98)",  label: "Très élevé" },
  { color: "rgb(178,24,43)",   label: "Critique" },
];

function HeatmapPage() {
  const [hour, setHour] = useState(8);

  const heat = useQuery({
    queryKey: ["heatmap", hour],
    queryFn: () => api.getHeatmap(hour),
  });

  const backendPoints = heat.data ?? [];
  const mockPoints    = generateHeatmap(hour);
  const finalHeat     = backendPoints.length > 0
    ? [...mockPoints, ...backendPoints.map(p => ({ ...p, weight: p.weight * 1.5 }))]
    : mockPoints;

  return (
    <AppShell>
      <Header title="Heatmap de congestion" subtitle="Densité de trafic par heure" />
      <main className="flex-1 relative">
        <MapComponent>
          {(map) => (
            <HeatmapOverlay map={map} data={finalHeat} intensity={0.5} />
          )}
        </MapComponent>

        {/* Slider heure — en haut */}
        <Card className="absolute top-4 left-1/2 -translate-x-1/2 z-10 px-6 py-3 bg-card/95 backdrop-blur shadow-lg flex items-center gap-4 min-w-[340px]">
          <span className="text-xs text-muted-foreground shrink-0">00h</span>
          <div className="flex-1 flex flex-col gap-1">
            <input
              type="range" min={0} max={23} value={hour}
              className="w-full accent-blue-500"
              onChange={(e) => setHour(Number(e.target.value))}
            />
            <div className="flex justify-between text-[10px] text-muted-foreground px-0.5">
              {[0,3,6,9,12,15,18,21,23].map(h => (
                <span key={h}>{String(h).padStart(2,"0")}</span>
              ))}
            </div>
          </div>
          <span className="text-xs text-muted-foreground shrink-0">23h</span>
          <div className="ml-2 bg-blue-50 border border-blue-200 rounded-md px-3 py-1 text-sm font-bold text-blue-700 shrink-0">
            {String(hour).padStart(2,"0")}h00
          </div>
        </Card>

        {/* Légende — en bas à droite */}
        <Card className="absolute bottom-6 right-4 z-10 p-3 bg-card/95 backdrop-blur shadow-lg min-w-[140px]">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2 font-semibold">
            Densité de trafic
          </div>
          <div className="space-y-1.5">
            {LEGEND.map(({ color, label }) => (
              <div key={label} className="flex items-center gap-2 text-xs">
                <span
                  className="w-4 h-3 rounded-sm shrink-0 border border-black/10"
                  style={{ background: color }}
                />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </Card>
      </main>
    </AppShell>
  );
}