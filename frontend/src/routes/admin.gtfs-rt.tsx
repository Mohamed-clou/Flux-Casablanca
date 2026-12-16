import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Radio, Activity, Clock, Database } from "lucide-react";

export const Route = createFileRoute("/admin/gtfs-rt")({ component: GtfsRtPage });

function GtfsRtPage() {
  const q = useQuery({ queryKey: ["gtfs-rt"], queryFn: api.gtfsRt, refetchInterval: 5000 });
  const d = q.data;
  const health = d?.health ?? 0;
  const healthy = health > 0.9;
  return (
    <div className="mx-auto max-w-4xl space-y-6 overflow-y-auto p-8">
      <header>
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground"><Radio className="h-3.5 w-3.5" /> Feed Monitor</div>
        <h1 className="mt-1 text-2xl font-semibold">GTFS Realtime</h1>
        <p className="mt-1 text-sm text-muted-foreground">Health and freshness of the live GTFS-RT feed powering the network.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Status</div>
              <div className="mt-1 flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${healthy ? "bg-success" : "bg-warning"} ${healthy ? "" : "animate-pulse"}`} />
                <span className="text-2xl font-semibold">{d?.status ?? "—"}</span>
              </div>
            </div>
            <Activity className={`h-5 w-5 ${healthy ? "text-success" : "text-warning"}`} />
          </div>
        </Card>
        <Card>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Health</div>
          <div className="mt-1 text-2xl font-semibold">{Math.round(health * 100)}%</div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-success transition-all" style={{ width: `${health * 100}%` }} />
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground"><Clock className="h-3 w-3" /> Last update</div>
          <div className="mt-1 text-base font-medium">{d?.last_update ? new Date(d.last_update).toLocaleTimeString() : "—"}</div>
          <div className="mt-0.5 text-xs text-muted-foreground">{d?.last_update ? new Date(d.last_update).toLocaleDateString() : ""}</div>
        </Card>
        <Card>
          <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground"><Database className="h-3 w-3" /> Entities</div>
          <div className="mt-1 text-2xl font-semibold">{d?.entities ?? 0}</div>
          <div className="mt-0.5 text-xs text-muted-foreground">vehicles + stops in feed</div>
        </Card>
      </div>

      <Card>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Feed source</div>
        <code className="mt-1 block break-all rounded-md bg-background/60 p-3 font-mono text-xs">{d?.feed_url ?? "—"}</code>
      </Card>

      <Card>
        <div className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Raw payload</div>
        <pre className="max-h-96 overflow-auto rounded-md bg-background/60 p-3 font-mono text-[11px] leading-relaxed text-muted-foreground">{JSON.stringify(d, null, 2)}</pre>
      </Card>
    </div>
  );
}
function Card({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-border bg-card p-5">{children}</div>;
}
