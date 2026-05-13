import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Bus, Flame, Target, BarChart3, ArrowRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Header } from "@/components/Header";
import { MapComponent } from "@/components/map/MapComponent";
import { NetworkLayer } from "@/components/map/NetworkLayer";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/")({ component: Dashboard });

function Dashboard() {
  const [hour, setHour] = useState(8);
  const [mode, setMode] = useState<"all" | "bus" | "tram">("all");
  const stops = useQuery({ queryKey: ["stops"], queryFn: api.getStops });
  const routes = useQuery({ queryKey: ["routes"], queryFn: api.getRoutes });

  const filteredRoutes = (routes.data ?? []).filter((r) => mode === "all" || r.type === mode);
  const filteredStops = (stops.data ?? []).filter((s) =>
    mode === "all" ? true : s.lines.some((id) => filteredRoutes.find((r) => r.id === id)),
  );

  return (
    <AppShell>
      <Header
        title="Dashboard"
        subtitle="Vue d'ensemble du réseau de mobilité — Casablanca"
        right={
          <div className="flex items-center gap-2">
            <Select value={String(hour)} onValueChange={(v) => setHour(Number(v))}>
              <SelectTrigger className="w-[110px] h-9"><SelectValue placeholder="Heure" /></SelectTrigger>
              <SelectContent>
                {Array.from({ length: 24 }, (_, h) => (
                  <SelectItem key={h} value={String(h)}>{String(h).padStart(2, "0")}:00</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
              <SelectTrigger className="w-[120px] h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous</SelectItem>
                <SelectItem value="bus">Bus</SelectItem>
                <SelectItem value="tram">Tramway</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />
      <main className="flex-1 relative">
        <MapComponent>
          {(map) => (
            <NetworkLayer map={map} routes={filteredRoutes} stops={filteredStops} />
          )}
        </MapComponent>

        {/* Floating quick actions */}
        <div className="absolute top-4 left-4 z-10 w-[300px] space-y-3">
          <Card className="p-4 bg-card/95 backdrop-blur shadow-lg">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Bienvenue</div>
            <div className="text-sm font-semibold mt-1">Plateforme d'analyse de mobilité</div>
            <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
              Explorez le réseau de transport, la congestion et l'accessibilité de Casablanca.
            </p>
          </Card>
          <div className="grid grid-cols-2 gap-2">
            <QuickLink to="/network" icon={Bus} label="Réseau" tone="bg-transit" />
            <QuickLink to="/heatmap" icon={Flame} label="Heatmap" tone="bg-congestion" />
            <QuickLink to="/isochrones" icon={Target} label="Isochrones" tone="bg-access" />
            <QuickLink to="/analysis" icon={BarChart3} label="Analyse" tone="bg-foreground" />
          </div>
        </div>

        {/* Stats strip */}
        <div className="absolute bottom-4 left-4 right-4 z-10 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-3xl">
          <Stat label="Lignes" value={String(filteredRoutes.length)} />
          <Stat label="Arrêts" value={String(filteredStops.length)} />
          <Stat label="Heure analysée" value={`${String(hour).padStart(2, "0")}:00`} />
          <Stat label="Mode" value={mode === "all" ? "Tous" : mode === "bus" ? "Bus" : "Tramway"} />
        </div>
      </main>
    </AppShell>
  );
}

function QuickLink({ to, icon: Icon, label, tone }: { to: string; icon: React.ElementType; label: string; tone: string }) {
  return (
    <Link to={to} className="group">
      <Card className="p-3 bg-card/95 backdrop-blur shadow-md hover:shadow-lg transition-shadow flex items-center gap-2.5">
        <div className={`size-8 rounded-md grid place-items-center text-white ${tone}`}>
          <Icon className="size-4" />
        </div>
        <div className="flex-1 text-sm font-medium">{label}</div>
        <ArrowRight className="size-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
      </Card>
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="px-4 py-3 bg-card/95 backdrop-blur shadow-md">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold mt-0.5">{value}</div>
    </Card>
  );
}
