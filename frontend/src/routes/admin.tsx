import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Shield, LayoutDashboard, Network, LogOut, ArrowLeft, Radio, BarChart3 } from "lucide-react";
import { MockBanner } from "@/components/mock-banner";

const ADMIN_PASSWORD = "casa2026";
const STORAGE_KEY = "casa_admin_authed";

export const Route = createFileRoute("/admin")({ component: AdminLayout });

function AdminLayout() {
  const [authed, setAuthed] = useState(false);
  const [pwd, setPwd] = useState("");
  const [error, setError] = useState("");
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (typeof window !== "undefined" && sessionStorage.getItem(STORAGE_KEY) === "1") setAuthed(true);
  }, []);

  if (!authed) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4">
        <form onSubmit={(e) => {
          e.preventDefault();
          if (pwd === ADMIN_PASSWORD) { sessionStorage.setItem(STORAGE_KEY, "1"); setAuthed(true); }
          else setError("Incorrect password");
        }} className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-xl">
          <div className="grid h-10 w-10 place-items-center rounded-md bg-primary/15 text-primary"><Shield className="h-5 w-5" /></div>
          <h1 className="mt-4 text-lg font-semibold">Admin access</h1>
          <p className="mt-1 text-xs text-muted-foreground">This area is restricted. Enter the admin password to continue.</p>
          <input type="password" value={pwd} onChange={(e) => { setPwd(e.target.value); setError(""); }}
            placeholder="Password" autoFocus
            className="mt-4 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
          {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
          <button type="submit" className="mt-3 w-full rounded-md bg-primary py-2 text-sm font-medium text-primary-foreground hover:opacity-90">Unlock</button>
          <Link to="/" className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3 w-3" /> Back to site</Link>
          <p className="mt-4 rounded bg-secondary/60 p-2 font-mono text-[10px] text-muted-foreground">Demo password: {ADMIN_PASSWORD}</p>
        </form>
      </div>
    );
  }

  const nav = [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { to: "/admin/network", label: "Network Analytics", icon: Network },
    { to: "/admin/gtfs-rt", label: "GTFS Realtime", icon: Radio },
    { to: "/admin/stats", label: "Statistics", icon: BarChart3 },
  ];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      <aside className="flex w-52 shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
        <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-4">
          <div className="grid h-8 w-8 place-items-center rounded-md bg-gradient-to-br from-primary to-accent text-primary-foreground"><Shield className="h-4 w-4" /></div>
          <div>
            <div className="text-sm font-semibold leading-tight">Admin</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Transport Flux</div>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 px-2 py-3">
          {nav.map((it) => {
            const active = it.exact ? pathname === it.to : pathname.startsWith(it.to);
            return (
              <Link key={it.to} to={it.to}
                className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm ${active ? "bg-sidebar-accent text-primary" : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"}`}>
                <it.icon className="h-4 w-4" /> {it.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-1 border-t border-sidebar-border p-2">
          <Link to="/app/live-map" className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent">
            <ArrowLeft className="h-4 w-4" /> Public app
          </Link>
          <button onClick={() => { sessionStorage.removeItem(STORAGE_KEY); setAuthed(false); }}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <MockBanner />
        <main className="min-h-0 flex-1 overflow-y-auto"><Outlet /></main>
      </div>
    </div>
  );
}
