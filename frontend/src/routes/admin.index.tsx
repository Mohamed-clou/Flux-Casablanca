import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  MapPin, Route as RouteIcon, Bus, TrainFront, Activity, Radio, Map as MapIcon, Flame,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip,
  PieChart, Pie, Cell, AreaChart, Area, CartesianGrid,
} from "recharts";

export const Route = createFileRoute("/admin/")({ component: AdminDashboard });

const COLORS = ["#22d3ee", "#38bdf8", "#fb923c", "#f59e0b", "#fbbf24"];

function AdminDashboard() {
  const stats = useQuery({ queryKey: ["dash"], queryFn: api.dashboardStats });
  const routes = useQuery({ queryKey: ["routes"], queryFn: api.routes });
  const vehicles = useQuery({ queryKey: ["vehicles"], queryFn: api.vehicles, refetchInterval: 4000 });

  const routeDist = (routes.data ?? []).map((r) => ({ name: r.short_name, value: r.geometry.length, color: r.color }));
  const stopDist = (routes.data ?? []).map((r) => ({ name: r.short_name, stops: r.geometry.length, color: r.color }));
  const activity = Array.from({ length: 12 }).map((_, i) => ({
    h: `${i * 2}:00`,
    vehicles: 10 + Math.round(Math.sin(i / 2) * 6 + Math.random() * 4),
  }));

  return (
    <div className="space-y-6 p-8">
      <header className="flex items-end justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Admin</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Network Dashboard</h1>
        </div>
        <div className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-xs">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-success" /></span>
          Feed: {stats.data?.feed_status ?? "—"}
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={<MapPin className="h-4 w-4" />} label="Total stops" value={stats.data?.total_stops ?? 0} />
        <Kpi icon={<RouteIcon className="h-4 w-4" />} label="Routes" value={stats.data?.total_routes ?? 0} />
        <Kpi icon={<Activity className="h-4 w-4" />} label="Live vehicles" value={vehicles.data?.length ?? 0} accent />
        <Kpi icon={<MapIcon className="h-4 w-4" />} label="Coverage" value={`${stats.data?.network_coverage_km2 ?? 0} km²`} />
        <Kpi icon={<TrainFront className="h-4 w-4 text-tram" />} label="Tram lines" value={stats.data?.tram_lines ?? 0} />
        <Kpi icon={<Bus className="h-4 w-4 text-bus" />} label="Bus lines" value={stats.data?.bus_lines ?? 0} />
        <Kpi icon={<Radio className="h-4 w-4" />} label="GTFS-RT" value={stats.data?.feed_status ?? "—"} />
        <Kpi icon={<Flame className="h-4 w-4 text-warning" />} label="Daily riders" value={(stats.data?.daily_riders ?? 0).toLocaleString()} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Vehicle activity (24h)" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={activity}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeOpacity={0.08} />
              <XAxis dataKey="h" stroke="rgba(255,255,255,0.5)" fontSize={11} />
              <YAxis stroke="rgba(255,255,255,0.5)" fontSize={11} />
              <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
              <Area type="monotone" dataKey="vehicles" stroke="#22d3ee" fill="url(#g1)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>
        <Panel title="Route distribution">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={routeDist} dataKey="value" innerRadius={50} outerRadius={80} paddingAngle={2}>
                {routeDist.map((e, i) => <Cell key={i} fill={e.color || COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap justify-center gap-3 text-xs">
            {routeDist.map((r) => (
              <span key={r.name} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: r.color }} />{r.name}</span>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="Stops per route">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={stopDist}>
            <CartesianGrid strokeOpacity={0.08} />
            <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" fontSize={11} />
            <YAxis stroke="rgba(255,255,255,0.5)" fontSize={11} />
            <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
            <Bar dataKey="stops" radius={[4, 4, 0, 0]}>
              {stopDist.map((e, i) => <Cell key={i} fill={e.color || COLORS[i % COLORS.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Panel>
    </div>
  );
}

function Kpi({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: any; accent?: boolean }) {
  return (
    <div className={`rounded-xl border border-border bg-card p-4 ${accent ? "ring-1 ring-primary/30" : ""}`}>
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-[10px] uppercase tracking-wider">{label}</span>
        {icon}
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight">{value}</div>
    </div>
  );
}
function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-border bg-card p-5 ${className ?? ""}`}>
      <h3 className="mb-3 text-xs uppercase tracking-wider text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}
