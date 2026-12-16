// Casablanca-centered mock GTFS data
export const CASA_CENTER: [number, number] = [-7.5898, 33.5731];

export type Stop = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  lines: string[];
  type: "tram" | "bus" | "multi";
};

export type Route = {
  id: string;
  short_name: string;
  long_name: string;
  type: "tram" | "bus";
  color: string;
  stops: string[];
  geometry: [number, number][];
};

export type Vehicle = {
  id: string;
  route_id: string;
  route_short: string;
  type: "tram" | "bus";
  lat: number;
  lon: number;
  bearing: number;
  speed: number;
  status: "in_transit" | "stopped" | "delayed";
  next_stop: string;
  eta_min: number;
};

// Tram T1 line approximation (Sidi Moumen ↔ Fac. Lettres)
const T1: [number, number][] = [
  [-7.5298, 33.6051], [-7.5398, 33.6021], [-7.5498, 33.5991], [-7.5598, 33.5961],
  [-7.5698, 33.5921], [-7.5798, 33.5881], [-7.5898, 33.5841], [-7.5998, 33.5801],
  [-7.6098, 33.5761], [-7.6198, 33.5721], [-7.6298, 33.5681], [-7.6398, 33.5641],
];
// Tram T2
const T2: [number, number][] = [
  [-7.5498, 33.6181], [-7.5598, 33.6121], [-7.5698, 33.6061], [-7.5798, 33.6001],
  [-7.5898, 33.5941], [-7.5998, 33.5881], [-7.6098, 33.5821], [-7.6198, 33.5761],
  [-7.6298, 33.5701], [-7.6398, 33.5641],
];
// Bus line 10
const B10: [number, number][] = [
  [-7.6398, 33.5541], [-7.6298, 33.5581], [-7.6198, 33.5621], [-7.6098, 33.5661],
  [-7.5998, 33.5701], [-7.5898, 33.5731], [-7.5798, 33.5761], [-7.5698, 33.5791],
  [-7.5598, 33.5821], [-7.5498, 33.5861],
];
const B20: [number, number][] = [
  [-7.5398, 33.5531], [-7.5498, 33.5591], [-7.5598, 33.5651], [-7.5698, 33.5711],
  [-7.5798, 33.5771], [-7.5898, 33.5831], [-7.5998, 33.5891], [-7.6098, 33.5951],
];
const B30: [number, number][] = [
  [-7.6498, 33.5731], [-7.6398, 33.5731], [-7.6298, 33.5731], [-7.6198, 33.5731],
  [-7.6098, 33.5731], [-7.5998, 33.5731], [-7.5898, 33.5731], [-7.5798, 33.5731],
  [-7.5698, 33.5731], [-7.5598, 33.5731], [-7.5498, 33.5731],
];

export const mockRoutes: Route[] = [
  { id: "T1", short_name: "T1", long_name: "Sidi Moumen ↔ Fac. Lettres", type: "tram", color: "#22d3ee", stops: [], geometry: T1 },
  { id: "T2", short_name: "T2", long_name: "Aïn Diab ↔ Sidi Bernoussi", type: "tram", color: "#38bdf8", stops: [], geometry: T2 },
  { id: "10", short_name: "10", long_name: "Hay Hassani ↔ Mohammedia", type: "bus", color: "#fb923c", stops: [], geometry: B10 },
  { id: "20", short_name: "20", long_name: "Maârif ↔ Bouskoura", type: "bus", color: "#f59e0b", stops: [], geometry: B20 },
  { id: "30", short_name: "30", long_name: "Anfa ↔ Aïn Sebaâ", type: "bus", color: "#fbbf24", stops: [], geometry: B30 },
];

const stopNames = [
  "Place des Nations Unies", "Hassan II", "Mohammed V", "Marrakech",
  "Casa Voyageurs", "Maârif", "Anfa", "Aïn Diab", "Sidi Moumen",
  "Sidi Bernoussi", "Hay Mohammadi", "Roches Noires", "Bourgogne",
  "Oasis", "Bouskoura", "Mohammedia", "Hay Hassani", "Lissasfa",
  "Médina", "Casa Port", "Triangle d'Or", "California", "Polo",
  "Beauséjour", "Gauthier", "Racine", "Palmier", "CIL", "Ghandi",
  "Sbata", "Derb Ghallef", "Al Fida", "Roudani", "2 Mars",
];

export const mockStops: Stop[] = (() => {
  const stops: Stop[] = [];
  let idx = 0;
  mockRoutes.forEach((r) => {
    r.geometry.forEach((g, i) => {
      const id = `S${(++idx).toString().padStart(3, "0")}`;
      const name = stopNames[idx % stopNames.length];
      stops.push({
        id,
        name,
        lat: g[1] + (Math.random() - 0.5) * 0.001,
        lon: g[0] + (Math.random() - 0.5) * 0.001,
        lines: [r.short_name],
        type: r.type,
      });
      r.stops.push(id);
    });
  });
  // Dedupe near-duplicates by merging lines
  const merged = new Map<string, Stop>();
  for (const s of stops) {
    const key = `${s.lat.toFixed(3)}_${s.lon.toFixed(3)}`;
    const existing = merged.get(key);
    if (existing) {
      existing.lines = Array.from(new Set([...existing.lines, ...s.lines]));
      if (existing.type !== s.type) existing.type = "multi";
    } else {
      merged.set(key, { ...s });
    }
  }
  return Array.from(merged.values());
})();

let vehicleSeq = 0;
function makeVehicles(): Vehicle[] {
  const v: Vehicle[] = [];
  mockRoutes.forEach((r) => {
    const count = r.type === "tram" ? 6 : 4;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const segIdx = Math.min(r.geometry.length - 2, Math.floor(t * (r.geometry.length - 1)));
      const a = r.geometry[segIdx];
      const b = r.geometry[segIdx + 1];
      const f = (t * (r.geometry.length - 1)) - segIdx;
      v.push({
        id: `V${(++vehicleSeq).toString().padStart(4, "0")}`,
        route_id: r.id,
        route_short: r.short_name,
        type: r.type,
        lat: a[1] + (b[1] - a[1]) * f,
        lon: a[0] + (b[0] - a[0]) * f,
        bearing: Math.atan2(b[0] - a[0], b[1] - a[1]) * (180 / Math.PI),
        speed: Math.round(15 + Math.random() * 35),
        status: Math.random() > 0.85 ? "delayed" : Math.random() > 0.9 ? "stopped" : "in_transit",
        next_stop: r.stops[Math.min(r.stops.length - 1, segIdx + 1)],
        eta_min: Math.round(1 + Math.random() * 8),
      });
    }
  });
  return v;
}

let _vehicles = makeVehicles();
const _vehicleProgress = new Map<string, number>();
_vehicles.forEach((v, i) => _vehicleProgress.set(v.id, (i % 10) / 10));

export function getMockVehicles(): Vehicle[] {
  // Animate positions along their route geometry
  _vehicles = _vehicles.map((v) => {
    const r = mockRoutes.find((x) => x.id === v.route_id)!;
    let p = (_vehicleProgress.get(v.id) ?? 0) + 0.008 + Math.random() * 0.004;
    if (p >= 1) p = 0;
    _vehicleProgress.set(v.id, p);
    const totalSeg = r.geometry.length - 1;
    const segIdx = Math.min(totalSeg - 1, Math.floor(p * totalSeg));
    const a = r.geometry[segIdx];
    const b = r.geometry[segIdx + 1];
    const f = p * totalSeg - segIdx;
    const lat = a[1] + (b[1] - a[1]) * f;
    const lon = a[0] + (b[0] - a[0]) * f;
    const bearing = Math.atan2(b[0] - a[0], b[1] - a[1]) * (180 / Math.PI);
    return { ...v, lat, lon, bearing };
  });
  return _vehicles;
}

export const mockStats = {
  total_stops: mockStops.length,
  total_routes: mockRoutes.length,
  total_vehicles: _vehicles.length,
  tram_lines: mockRoutes.filter((r) => r.type === "tram").length,
  bus_lines: mockRoutes.filter((r) => r.type === "bus").length,
  feed_status: "OK",
  last_update: new Date().toISOString(),
  network_coverage_km2: 142.6,
  daily_riders: 412_000,
};

export function mockSchedule(_stopId: string) {
  const now = Date.now();
  return Array.from({ length: 8 }).map((_, i) => {
    const r = mockRoutes[i % mockRoutes.length];
    return {
      route: r.short_name,
      type: r.type,
      headsign: r.long_name.split("↔")[1]?.trim() ?? r.long_name,
      eta_min: 2 + i * 4 + Math.floor(Math.random() * 3),
      time: new Date(now + (2 + i * 4) * 60_000).toISOString(),
    };
  });
}

export function mockJourney(origin: string, destination: string) {
  const oStop = mockStops.find((s) => s.name === origin) ?? mockStops[0];
  const dStop = mockStops.find((s) => s.name === destination) ?? mockStops[mockStops.length - 1];
  const r1 = mockRoutes[0];
  const r2 = mockRoutes[2];
  const mid: [number, number] = [(oStop.lon + dStop.lon) / 2, (oStop.lat + dStop.lat) / 2];
  return {
    duration_min: 32,
    transfers: 1,
    walk_min: 6,
    legs: [
      { mode: "walk", from: "Your location", to: oStop.name, duration_min: 3, geometry: [[oStop.lon - 0.002, oStop.lat - 0.002], [oStop.lon, oStop.lat]] },
      { mode: "transit", route: r1.short_name, route_type: r1.type, color: r1.color, from: oStop.name, to: "Mohammed V", duration_min: 14, geometry: [[oStop.lon, oStop.lat], mid] },
      { mode: "walk", from: "Mohammed V", to: "Mohammed V (Bus)", duration_min: 3, geometry: [mid, [mid[0] + 0.001, mid[1]]] },
      { mode: "transit", route: r2.short_name, route_type: r2.type, color: r2.color, from: "Mohammed V (Bus)", to: dStop.name, duration_min: 12, geometry: [[mid[0] + 0.001, mid[1]], [dStop.lon, dStop.lat]] },
    ],
  };
}

export function mockIsochrone(originId: string, minutes: number) {
  const o = mockStops.find((s) => s.id === originId) ?? mockStops[0];
  // Build a rough polygon — radius scales with minutes (~ walk + transit)
  const km = Math.min(8, minutes * 0.4);
  const r = km / 111;
  const ring: [number, number][] = [];
  const sides = 28;
  for (let i = 0; i <= sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const jitter = 0.7 + Math.random() * 0.5;
    ring.push([o.lon + Math.cos(a) * r * jitter * 1.2, o.lat + Math.sin(a) * r * jitter]);
  }
  const reachable = mockStops.filter((s) => {
    const dx = (s.lon - o.lon) * 90;
    const dy = (s.lat - o.lat) * 111;
    return Math.sqrt(dx * dx + dy * dy) < km;
  });
  return {
    origin: o,
    minutes,
    polygon: ring,
    reachable_stops: reachable,
    coverage_km2: Math.round(Math.PI * km * km * 10) / 10,
    stops_reached: reachable.length,
    routes_reached: Array.from(new Set(reachable.flatMap((s) => s.lines))).length,
  };
}

export function mockNearby(lat: number, lon: number) {
  return mockStops
    .map((s) => {
      const dx = (s.lon - lon) * 90;
      const dy = (s.lat - lat) * 111;
      const dist_m = Math.round(Math.sqrt(dx * dx + dy * dy) * 1000);
      return { ...s, distance_m: dist_m, walk_min: Math.max(1, Math.round(dist_m / 80)) };
    })
    .sort((a, b) => a.distance_m - b.distance_m)
    .slice(0, 12);
}

export const mockHeatmap = mockStops.map((s) => ({
  lat: s.lat,
  lon: s.lon,
  weight: s.lines.length + (s.type === "multi" ? 2 : 0),
}));
