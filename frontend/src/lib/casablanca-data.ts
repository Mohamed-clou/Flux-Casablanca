// Mock data for Casablanca transit network — used as fallback when no backend is configured.
// Replace by real FastAPI endpoints via VITE_API_URL.

export type TransitType = "bus" | "tram";

export interface Stop {
  id: string;
  name: string;
  lat: number;
  lon: number;
  lines: string[];
}

export interface RouteLine {
  id: string;
  name: string;
  type: TransitType;
  color: string;
  geometry: { type: "LineString"; coordinates: [number, number][] };
}

export interface HeatPoint { lat: number; lon: number; weight: number; }

export const CASA_CENTER: [number, number] = [-7.5898, 33.5731];

// Tramway T1 (simplified path: Sidi Moumen → Facultés)
const T1: [number, number][] = [
  [-7.49, 33.59], [-7.52, 33.585], [-7.55, 33.58], [-7.58, 33.575],
  [-7.60, 33.575], [-7.62, 33.58], [-7.65, 33.585], [-7.68, 33.59],
];
// Tramway T2 (Aïn Diab → Sidi Bernoussi, simplified)
const T2: [number, number][] = [
  [-7.68, 33.60], [-7.65, 33.60], [-7.62, 33.595], [-7.59, 33.59],
  [-7.56, 33.595], [-7.53, 33.60], [-7.50, 33.605],
];
// Bus 10 (Maarif loop)
const B10: [number, number][] = [
  [-7.63, 33.57], [-7.62, 33.565], [-7.605, 33.56], [-7.595, 33.565],
  [-7.59, 33.575], [-7.605, 33.58], [-7.625, 33.578], [-7.63, 33.57],
];
// Bus 20 (Anfa → Centre-ville)
const B20: [number, number][] = [
  [-7.66, 33.585], [-7.64, 33.582], [-7.62, 33.58], [-7.60, 33.578],
  [-7.585, 33.575], [-7.57, 33.572],
];

export const ROUTES: RouteLine[] = [
  { id: "T1", name: "Tramway T1", type: "tram", color: "#1e88e5", geometry: { type: "LineString", coordinates: T1 } },
  { id: "T2", name: "Tramway T2", type: "tram", color: "#3949ab", geometry: { type: "LineString", coordinates: T2 } },
  { id: "B10", name: "Bus 10", type: "bus", color: "#00897b", geometry: { type: "LineString", coordinates: B10 } },
  { id: "B20", name: "Bus 20", type: "bus", color: "#43a047", geometry: { type: "LineString", coordinates: B20 } },
];

function makeStops(line: RouteLine): Stop[] {
  return line.geometry.coordinates.map((c, i) => ({
    id: `${line.id}-S${i + 1}`,
    name: `${line.name} — Arrêt ${i + 1}`,
    lat: c[1], lon: c[0],
    lines: [line.id],
  }));
}

// Merge stops within ~80m radius and aggregate lines
function mergeStops(all: Stop[]): Stop[] {
  const out: Stop[] = [];
  for (const s of all) {
    const near = out.find(o => Math.hypot(o.lat - s.lat, o.lon - s.lon) < 0.001);
    if (near) {
      for (const l of s.lines) if (!near.lines.includes(l)) near.lines.push(l);
    } else out.push({ ...s });
  }
  return out;
}

export const STOPS: Stop[] = mergeStops(ROUTES.flatMap(makeStops));

// Heatmap generator: hot zones near downtown + Maarif during peak hours
export function generateHeatmap(hour: number): HeatPoint[] {
  const peak = (h: number) => {
    const morning = Math.exp(-((h - 8) ** 2) / 4);
    const evening = Math.exp(-((h - 18) ** 2) / 4);
    const noon = 0.5 * Math.exp(-((h - 13) ** 2) / 6);
    return Math.max(morning, evening, noon, 0.15);
  };
  const intensity = peak(hour);
  const hotspots: [number, number, number][] = [
    [-7.589, 33.573, 1.0],   // Centre-ville
    [-7.625, 33.572, 0.9],   // Maarif
    [-7.605, 33.585, 0.7],   // Casa-Port
    [-7.66, 33.59, 0.6],     // Ain Diab
    [-7.55, 33.59, 0.7],     // Sidi Moumen
    [-7.62, 33.555, 0.5],    // Oasis
  ];
  const points: HeatPoint[] = [];
  for (const [lon, lat, w] of hotspots) {
    const n = Math.floor(120 * w * intensity);
    for (let i = 0; i < n; i++) {
      const r = Math.random() * 0.015;
      const a = Math.random() * Math.PI * 2;
      points.push({
        lon: lon + r * Math.cos(a),
        lat: lat + r * Math.sin(a),
        weight: w * intensity * (0.6 + Math.random() * 0.4),
      });
    }
  }
  return points;
}

// Isochrone polygon: rough circle around stop scaled by minutes (avg 18 km/h transit)
export function generateIsochrone(stopId: string, minutes: number) {
  const stop = STOPS.find(s => s.id === stopId);
  if (!stop) return null;
  const km = (minutes / 60) * 14; // avg effective speed
  const degLat = km / 111;
  const degLon = km / (111 * Math.cos((stop.lat * Math.PI) / 180));
  const points: [number, number][] = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    // irregular shape — transit reach is not a perfect circle
    const noise = 0.75 + 0.35 * Math.sin(a * 3) + 0.15 * Math.cos(a * 5);
    points.push([stop.lon + degLon * Math.cos(a) * noise, stop.lat + degLat * Math.sin(a) * noise]);
  }
  return {
    type: "Feature" as const,
    properties: { stopId, minutes },
    geometry: { type: "Polygon" as const, coordinates: [points] },
  };
}

export interface SaturationStats {
  topStops: { name: string; visits: number }[];
  congestedZones: { name: string; level: number }[];
  underservedZones: { name: string; score: number }[];
  hourly: { hour: number; congestion: number; ridership: number }[];
}

export function generateSaturation(): SaturationStats {
  return {
    topStops: [
      { name: "Casa-Port", visits: 18420 },
      { name: "Place des Nations Unies", visits: 16210 },
      { name: "Maarif Centre", visits: 14380 },
      { name: "Ain Diab Corniche", visits: 12100 },
      { name: "Sidi Moumen", visits: 11250 },
      { name: "Facultés", visits: 9870 },
      { name: "Oasis", visits: 8540 },
      { name: "Anfa", visits: 7920 },
      { name: "Hay Hassani", visits: 7110 },
      { name: "Bernoussi", visits: 6840 },
    ],
    congestedZones: [
      { name: "Centre-ville", level: 0.92 },
      { name: "Maarif", level: 0.84 },
      { name: "Casa-Port", level: 0.71 },
      { name: "2 Mars", level: 0.66 },
    ],
    underservedZones: [
      { name: "Lissasfa", score: 0.28 },
      { name: "Errahma", score: 0.34 },
      { name: "Ouled Ahmed", score: 0.41 },
    ],
    hourly: Array.from({ length: 24 }, (_, h) => {
      const c = Math.max(0.1, Math.exp(-((h - 8) ** 2) / 5) + Math.exp(-((h - 18) ** 2) / 5));
      return { hour: h, congestion: +c.toFixed(2), ridership: Math.round(c * 4200) };
    }),
  };
}
