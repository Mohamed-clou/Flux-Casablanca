/**
 * Centralized API service.
 * Reads base URL from VITE_API_BASE_URL (or VITE_API_BASE) and uses the live backend.
 */
import { CASA_CENTER } from "./mock-data";
import type { Route, Stop, Vehicle } from "./mock-data";

const BASE = (import.meta.env?.VITE_API_BASE_URL ?? import.meta.env?.VITE_API_BASE ?? "")
  .replace(/\/$/, "");

type Mode = "live" | "mock" | "unknown";
let _mode: Mode = "unknown";
const listeners = new Set<(m: Mode) => void>();
export function getApiMode() { return _mode; }
export function onApiModeChange(cb: (m: Mode) => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
function setMode(m: Mode) {
  if (_mode === m) return;
  _mode = m;
  listeners.forEach((cb) => cb(m));
}

async function fetchJson<T>(path: string): Promise<T> {
  const url = `${BASE}${path}`;
  if (!BASE) {
    setMode("mock");
    throw new Error("API base URL is not configured");
  }
  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Request failed: ${res.status} ${res.statusText}`);
    }
    setMode("live");
    return (await res.json()) as T;
  } catch {
    setMode("mock");
    throw new Error(`Unable to reach ${url}`);
  }
}

export const api = {
  center: CASA_CENTER,
  stops: () => fetchJson<Stop[]>("/api/stops/"),
  stop: (id: string) => fetchJson<Stop>("/api/stops/" + id),
  stopLines: (id: string) => fetchJson<string[]>("/api/stops/" + id + "/lines"),
  stopSchedule: (id: string) => fetchJson<any[]>("/api/stops/" + id + "/schedule"),
  searchStops: (q: string) => fetchJson<Stop[]>("/api/stops/search?q=" + encodeURIComponent(q)),
  search: (q: string) => fetchJson<{ stops: Stop[]; routes: Route[] }>("/api/search/?q=" + encodeURIComponent(q)),
  nearby: (lat: number, lon: number) => fetchJson<any[]>("/api/nearby/?lat=" + lat + "&lon=" + lon),
  routes: () => fetchJson<Route[]>("/api/routes/"),
  routesGeo: () => fetchJson<any>("/api/routes/geo"),
  routeLive: (id: string) => fetchJson<any[]>("/api/routes/" + id + "/live"),
  vehicles: () => fetchJson<Vehicle[]>("/api/vehicles/"),
  vehicleDetails: (routeId: string) => fetchJson<any[]>("/api/vehicle-details/" + routeId),
  gtfsRt: () => fetchJson<any>("/api/gtfs-rt/"),
  journey: async (origin: string, destination: string) => {
    const data = await fetchJson<any>(
      "/api/journey/?origin=" + encodeURIComponent(origin) + "&destination=" + encodeURIComponent(destination)
    );
    if (data?.error) throw new Error(data.error);
    return data;
  },
  isochrone: (originId: string, minutes: number) => fetchJson<any>("/api/isochrone/?stop_id=" + encodeURIComponent(originId) + "&minutes=" + minutes),
  heatmap: () => fetchJson<any>("/api/heatmap/"),
  dashboardStats: () => fetchJson<any>("/api/dashboard/stats"),
  networkGeoJSON: () => fetchJson<any>("/api/network/geojson"),
};

export type { Stop, Route, Vehicle };
