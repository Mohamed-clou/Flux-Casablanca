import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { BarChart3 } from "lucide-react";

export const Route = createFileRoute("/admin/stats")({ component: StatsPage });

function StatsPage() {
  const stats = useQuery({ queryKey: ["dash"], queryFn: api.dashboardStats });
  const routes = useQuery({ queryKey: ["routes"], queryFn: api.routes });
  const stops = useQuery({ queryKey: ["stops"], queryFn: api.stops });
  const vehicles = useQuery({ queryKey: ["vehicles"], queryFn: api.vehicles, refetchInterval: 5000 });

  const byRoute = (routes.data ?? []).map((r) => ({
    ...r,
    vehicles: (vehicles.data ?? []).filter((v) => v.route_id === r.id).length,
    stops: r.geometry.length,
  }));

  return (
    <div className="space-y-6 p-8">
      <header>
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground"><BarChart3 className="h-3.5 w-3.5" /> Reporting</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Statistics</h1>
        <p className="mt-1 text-sm text-muted-foreground">Detailed counts across the network.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-4">
        <Tile label="Total stops" value={stats.data?.total_stops ?? stops.data?.length ?? 0} />
        <Tile label="Total routes" value={stats.data?.total_routes ?? routes.data?.length ?? 0} />
        <Tile label="Tram lines" value={stats.data?.tram_lines ?? 0} />
        <Tile label="Bus lines" value={stats.data?.bus_lines ?? 0} />
        <Tile label="Vehicles online" value={vehicles.data?.length ?? 0} />
        <Tile label="Coverage" value={`${stats.data?.network_coverage_km2 ?? 0} km²`} />
        <Tile label="Daily riders" value={(stats.data?.daily_riders ?? 0).toLocaleString()} />
        <Tile label="Feed" value={stats.data?.feed_status ?? "—"} />
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-3 text-xs uppercase tracking-wider text-muted-foreground">Routes breakdown</div>
        <table className="w-full text-sm">
          <thead className="text-left text-[11px] uppercase tracking-wider text-muted-foreground">
            <tr className="border-b border-border">
              <th className="px-5 py-2.5">Route</th>
              <th className="px-5 py-2.5">Name</th>
              <th className="px-5 py-2.5">Type</th>
              <th className="px-5 py-2.5 text-right">Stops</th>
              <th className="px-5 py-2.5 text-right">Vehicles</th>
            </tr>
          </thead>
          <tbody>
            {byRoute.map((r) => (
              <tr key={r.id} className="border-b border-border/60 last:border-b-0">
                <td className="px-5 py-2.5"><span className="rounded px-1.5 py-0.5 text-xs font-bold" style={{ backgroundColor: r.color + "22", color: r.color }}>{r.short_name}</span></td>
                <td className="px-5 py-2.5">{r.long_name}</td>
                <td className="px-5 py-2.5 capitalize text-muted-foreground">{r.type}</td>
                <td className="px-5 py-2.5 text-right font-mono">{r.stops}</td>
                <td className="px-5 py-2.5 text-right font-mono">{r.vehicles}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: any }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
    </div>
  );
}
