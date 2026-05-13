import {
  STOPS, ROUTES, generateHeatmap, generateIsochrone, generateSaturation,
  type Stop, type RouteLine, type HeatPoint, type SaturationStats,
} from "./casablanca-data";

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "");

async function tryFetch<T>(path: string, fallback: () => T | Promise<T>): Promise<T> {
  if (!BASE) return await fallback();
  try {
    const r = await fetch(`${BASE}${path}`, { headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(`${r.status}`);
    return (await r.json()) as T;
  } catch {
    return await fallback();
  }
}

export const api = {
  getStops: () =>
    tryFetch<any[]>("/stops", () => STOPS).then((raw) =>
      raw.map((s) =>
        s.id !== undefined ? s : {
          id:    s.stop_id,
          name:  s.stop_name,
          lat:   parseFloat(s.stop_lat),
          lon:   parseFloat(s.stop_lon),
          lines: [],
        }
      )
    ),

  getRoutes: () =>
  tryFetch<any[]>("/routes", () => ROUTES).then((raw) =>
    raw.map((r) =>
      r.id !== undefined ? r : {
        id:       r.route_id,
        name:     r.name ?? r.route_id,
        type:     r.type === "tramway" ? "tram" : "bus",
        color:    r.color ?? "#1e88e5",
        geometry: r.geometry ?? { type: "LineString", coordinates: [] },
      }
    )
  ),

  getHeatmap: (hour: number) =>
    tryFetch<HeatPoint[]>(`/heatmap?hour=${hour}`, () => generateHeatmap(hour)),

  getIsochrone: (stop: { id: string; lat: number; lon: number }, minutes: number) =>
  tryFetch<GeoJSON.Feature | null>(
    `/isochrone?stop_id=${encodeURIComponent(stop.id)}&minutes=${minutes}`,
    () => {
      const km     = (minutes / 60) * 14;
      const degLat = km / 111;
      const degLon = km / (111 * Math.cos((stop.lat * Math.PI) / 180));
      const N      = 48;
      const points: [number, number][] = [];
      for (let i = 0; i <= N; i++) {
        const a     = (i / N) * Math.PI * 2;
        const noise = 0.75 + 0.35 * Math.sin(a * 3) + 0.15 * Math.cos(a * 5);
        points.push([
          stop.lon + degLon * Math.cos(a) * noise,
          stop.lat + degLat * Math.sin(a) * noise,
        ]);
      }
      return Promise.resolve({
        type:       "Feature" as const,
        properties: { stopId: stop.id, minutes },
        geometry:   { type: "Polygon" as const, coordinates: [points] },
      });
    }
  ),

  getSaturation: () =>
    tryFetch<SaturationStats>("/saturation", () => generateSaturation()),
};

export const usingMock = !BASE;