import { useQuery } from "@tanstack/react-query";
import type { Stop, HeatPoint, RouteLine } from "@/lib/casablanca-data";
import { ROUTES } from "@/lib/casablanca-data";

export const useStops = () =>
  useQuery<Stop[]>({
    queryKey: ["stops"],
    queryFn: async () => {
      const res = await fetch("/api/stops");
      if (!res.ok) throw new Error("Erreur stops");
      const raw = await res.json();
      // Le backend ne renvoie pas 'lines' → on met []
      return raw.map((s: any): Stop => ({
        id:    s.stop_id,
        name:  s.stop_name,
        lat:   parseFloat(s.stop_lat),
        lon:   parseFloat(s.stop_lon),
        lines: [],
      }));
    },
  });

export const useRoutes = () =>
  useQuery<RouteLine[]>({
    queryKey: ["routes"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/routes");
        if (!res.ok) return ROUTES; // fallback mock si 500
        return await res.json();
      } catch {
        return ROUTES; // fallback si réseau coupé
      }
    },
  });

export const useHeatmap = (hour: number = 8) =>
  useQuery<HeatPoint[]>({
    queryKey: ["heatmap", hour],
    queryFn: async () => {
      const res = await fetch(`/api/heatmap?hour=${hour}`);
      if (!res.ok) throw new Error("Erreur heatmap");
      return res.json(); // {lat, lon, weight} → correspond déjà à HeatPoint ✓
    },
  });

export const useIsochrone = (lat?: number, lon?: number, time: number = 15) =>
  useQuery({
    queryKey: ["isochrone", lat, lon, time],
    enabled: !!lat && !!lon,
    queryFn: async () => {
      const res = await fetch(`/api/isochrone?lat=${lat}&lon=${lon}&time=${time}`);
      if (!res.ok) throw new Error("Erreur isochrone");
      return res.json();
    },
  });