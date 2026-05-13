import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, Bus, Flame, Target, BarChart3, Database, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/network", label: "Réseau", icon: Bus },
  { to: "/heatmap", label: "Heatmap", icon: Flame },
  { to: "/isochrones", label: "Isochrones", icon: Target },
  { to: "/analysis", label: "Analyse", icon: BarChart3 },
  { to: "/admin", label: "Admin", icon: Database },
] as const;

export function Sidebar() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <div className="px-5 py-5 flex items-center gap-2 border-b border-sidebar-border">
        <div className="size-9 rounded-lg bg-sidebar-primary grid place-items-center">
          <MapPin className="size-5 text-sidebar-primary-foreground" />
        </div>
        <div>
          <div className="text-sm font-semibold leading-tight">UrbanFlow</div>
          <div className="text-[11px] text-sidebar-foreground/60">Casablanca · Mobility</div>
        </div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {items.map(({ to, label, icon: Icon }) => {
          const active = to === "/" ? path === "/" : path.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-sidebar-border">
        <div className="text-[11px] text-sidebar-foreground/50 leading-relaxed">
          Plateforme académique d'analyse de mobilité urbaine
        </div>
      </div>
    </aside>
  );
}
