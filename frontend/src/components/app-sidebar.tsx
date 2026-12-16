import { Link, useRouterState } from "@tanstack/react-router";
import {
  Map, MapPin, Route as RouteIcon, Bus, Navigation, Compass,
  Radar, Home, ChevronsLeft, ChevronsRight, Shield,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/", label: "Home", icon: Home, exact: true },
  { to: "/app/live-map", label: "Live Map", icon: Map },
  { to: "/app/stops", label: "Stops", icon: MapPin },
  { to: "/app/routes", label: "Routes", icon: RouteIcon },
  { to: "/app/journey", label: "Journey Planner", icon: Navigation },
  { to: "/app/isochrone", label: "Isochrones", icon: Compass },
  { to: "/app/nearby", label: "Nearby Stops", icon: Radar },
  { to: "/app/vehicles", label: "Live Vehicles", icon: Bus },
];

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(true);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <aside
      className={cn(
        "relative z-20 flex h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200",
        collapsed ? "w-14" : "w-56",
      )}
    >
      <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-3">
        <Link to="/" className="flex items-center gap-2 text-sidebar-foreground">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-gradient-to-br from-primary to-accent text-primary-foreground">
            <Bus className="h-4 w-4" />
          </div>
          {!collapsed && (
            <span className="truncate text-[12px] font-semibold leading-tight">
              Transport Flux
              <br />
              <span className="text-[10px] font-normal text-muted-foreground">Casablanca</span>
            </span>
          )}
        </Link>
      </div>

      <nav className="flex-1 space-y-0.5 px-1.5 py-2">
        {nav.map((item) => {
          const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              title={collapsed ? item.label : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-md px-2 py-2 text-[13px] transition-colors",
                active
                  ? "bg-sidebar-accent text-primary"
                  : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground",
              )}
            >
              {active && <span className="absolute -left-1.5 top-1.5 h-5 w-0.5 rounded-r bg-primary" />}
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-0.5 border-t border-sidebar-border px-1.5 py-2">
        <Link
          to="/admin"
          title={collapsed ? "Admin" : undefined}
          className="flex items-center gap-3 rounded-md px-2 py-2 text-[13px] text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground"
        >
          <Shield className="h-[18px] w-[18px] shrink-0" />
          {!collapsed && <span>Admin</span>}
        </Link>
        <button
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? "Expand" : "Collapse"}
          className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-[13px] text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
        >
          {collapsed ? <ChevronsRight className="h-[18px] w-[18px]" /> : <ChevronsLeft className="h-[18px] w-[18px]" />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
