import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { Header } from "@/components/Header";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { TrendingUp, AlertTriangle, MapPinOff } from "lucide-react";

export const Route = createFileRoute("/analysis")({ component: AnalysisPage });

function AnalysisPage() {
  const { data, isLoading } = useQuery({ queryKey: ["saturation"], queryFn: api.getSaturation });

  return (
    <AppShell>
      <Header title="Analyse urbaine" subtitle="Statistiques globales du réseau" />
      <main className="flex-1 overflow-auto p-6 bg-muted/30">
        {isLoading || !data ? (
          <div className="text-sm text-muted-foreground">Chargement des statistiques…</div>
        ) : (
          <div className="max-w-7xl mx-auto space-y-6">
            {/* KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <KPI label="Arrêts top trafic" value={data.topStops.length.toString()} tone="bg-transit" icon={TrendingUp} />
              <KPI label="Zones congestionnées" value={data.congestedZones.length.toString()} tone="bg-congestion" icon={AlertTriangle} />
              <KPI label="Zones mal desservies" value={data.underservedZones.length.toString()} tone="bg-warning" icon={MapPinOff} />
              <KPI label="Pic ridership" value={Math.max(...data.hourly.map((h) => h.ridership)).toLocaleString()} tone="bg-access" icon={TrendingUp} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="p-5">
                <div className="flex items-baseline justify-between mb-4">
                  <h2 className="text-sm font-semibold">Top 10 arrêts les plus fréquentés</h2>
                  <span className="text-xs text-muted-foreground">visites / jour</span>
                </div>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={data.topStops} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 245)" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={140} />
                    <Tooltip cursor={{ fill: "oklch(0.96 0.01 245)" }} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="visits" fill="oklch(0.55 0.18 245)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>

              <Card className="p-5">
                <div className="flex items-baseline justify-between mb-4">
                  <h2 className="text-sm font-semibold">Congestion & ridership horaire</h2>
                  <span className="text-xs text-muted-foreground">24 h</span>
                </div>
                <ResponsiveContainer width="100%" height={320}>
                  <LineChart data={data.hourly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 245)" />
                    <XAxis dataKey="hour" tick={{ fontSize: 11 }} tickFormatter={(h) => `${h}h`} />
                    <YAxis yAxisId="l" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                    <Line yAxisId="l" type="monotone" dataKey="ridership" stroke="oklch(0.55 0.18 245)" strokeWidth={2} dot={false} />
                    <Line yAxisId="r" type="monotone" dataKey="congestion" stroke="oklch(0.62 0.23 27)" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="p-5">
                <h2 className="text-sm font-semibold mb-3">Zones congestionnées</h2>
                <ul className="space-y-2.5">
                  {data.congestedZones.map((z) => (
                    <li key={z.name}>
                      <div className="flex justify-between text-sm mb-1">
                        <span>{z.name}</span>
                        <span className="text-muted-foreground tabular-nums">{Math.round(z.level * 100)}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-congestion" style={{ width: `${z.level * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-5">
                <h2 className="text-sm font-semibold mb-3">Zones mal desservies</h2>
                <ul className="space-y-2.5">
                  {data.underservedZones.map((z) => (
                    <li key={z.name}>
                      <div className="flex justify-between text-sm mb-1">
                        <span>{z.name}</span>
                        <span className="text-muted-foreground tabular-nums">Score {z.score.toFixed(2)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-warning" style={{ width: `${z.score * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground mt-4">Score d'accessibilité (0 = isolé, 1 = très desservi)</p>
              </Card>
            </div>
          </div>
        )}
      </main>
    </AppShell>
  );
}

function KPI({ label, value, tone, icon: Icon }: { label: string; value: string; tone: string; icon: React.ElementType }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <div className={`size-9 rounded-md grid place-items-center text-white ${tone}`}>
          <Icon className="size-4" />
        </div>
      </div>
      <div className="mt-3 text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
    </Card>
  );
}
