import pandas as pd
import networkx as nx
from shapely.geometry import MultiPoint
import math


def gtfs_time_to_seconds(t: str) -> int:
    h, m, s = map(int, t.split(":"))
    return h * 3600 + m * 60 + s


def build_graph():
    df = pd.read_csv("data/stop_times.txt")
    df = df.sort_values(["trip_id", "stop_sequence"])

    G = nx.DiGraph()

    for trip_id, trip_df in df.groupby("trip_id"):
        prev_stop = None
        prev_dep = None

        for _, row in trip_df.iterrows():
            stop = row["stop_id"]
            G.add_node(stop)

            arr = gtfs_time_to_seconds(row["arrival_time"])

            if prev_stop is not None and prev_dep is not None:
                travel_min = max(1, round((arr - prev_dep) / 60))
                # si plusieurs trips desservent le même tronçon, on garde le plus rapide
                if G.has_edge(prev_stop, stop):
                    if travel_min < G[prev_stop][stop]["weight"]:
                        G[prev_stop][stop]["weight"] = travel_min
                        G[prev_stop][stop]["trip_id"] = trip_id
                else:
                    G.add_edge(prev_stop, stop, weight=travel_min, trip_id=trip_id)

            prev_stop = stop
            prev_dep = gtfs_time_to_seconds(row["departure_time"])

    return G

def get_isochrone(stop_id, minutes):
    G = build_graph()

    lengths = nx.single_source_dijkstra_path_length(
        G,
        stop_id,
        cutoff=minutes,
    )

    return {
        "reachable_stops": list(lengths.keys()),
        "count": len(lengths),
    }


WALK_SPEED_M_PER_MIN = 80   # ~4.8 km/h
MAX_WALK_TO_STOP_M = 800    # au-delà, on ne propose pas de marcher jusqu'à un arrêt
ISOCHRONE_CIRCLE_RESOLUTION = 24  # nb de points par cercle de marche


def _project_xy(lat, lon, origin_lat, origin_lon):
    """Projection équirectangulaire locale (en mètres) centrée sur l'origine.
    Suffisant pour la petite échelle d'une isochrone urbaine."""
    x = (lon - origin_lon) * 111_320 * math.cos(math.radians(origin_lat))
    y = (lat - origin_lat) * 110_540
    return x, y


def _unproject_xy(x, y, origin_lat, origin_lon):
    lon = origin_lon + x / (111_320 * math.cos(math.radians(origin_lat)))
    lat = origin_lat + y / 110_540
    return lat, lon


def _circle_points(cx, cy, radius_m, n=ISOCHRONE_CIRCLE_RESOLUTION):
    """Points (repère local en mètres) formant un cercle de marche autour de (cx, cy)."""
    if radius_m <= 0:
        return [(cx, cy)]
    return [
        (
            cx + radius_m * math.cos(2 * math.pi * i / n),
            cy + radius_m * math.sin(2 * math.pi * i / n),
        )
        for i in range(n)
    ]


def get_isochrone_polygon(stop_id, minutes=30):
    """Calcule UNE seule zone (polygone) représentant tout ce qui est atteignable
    depuis `stop_id` en `minutes` minutes (transport + marge de marche restante
    après le dernier arrêt), plus la liste des arrêts inclus dans cette zone."""
    G = build_graph()

    if stop_id not in G:
        return {"error": "Unknown stop"}

    # temps de trajet en transport (minutes) jusqu'à chaque arrêt atteignable
    lengths = nx.single_source_dijkstra_path_length(G, stop_id, cutoff=minutes)

    stops_df = pd.read_csv("data/stops.txt")
    stop_times_df = pd.read_csv("data/stop_times.txt")

    stop_lookup = {}
    for _, row in stops_df.iterrows():
        stop_lookup[row["stop_id"]] = {
            "id": row["stop_id"],
            "name": row["stop_name"],
            "lat": float(row["stop_lat"]),
            "lon": float(row["stop_lon"]),
        }

    origin = stop_lookup.get(stop_id)
    if origin is None:
        return {"error": "Unknown stop"}

    reachable = []
    routes_reached = set()

    # Tous les points (repère local en mètres, centré sur l'origine) qui serviront
    # à construire LA zone unique. On ne se base pas seulement sur les positions
    # des arrêts : pour chaque arrêt atteint, on ajoute un cercle de marche
    # correspondant au temps qu'il reste une fois descendu à cet arrêt.
    buffer_points = []

    for stop, travel_min in lengths.items():
        stop_info = stop_lookup.get(stop)
        if not stop_info:
            continue
        reachable.append(stop_info)

        matching = stop_times_df[stop_times_df["stop_id"] == stop]
        for route in matching["trip_id"].astype(str).map(lambda x: x.split("_")[0]).unique():
            routes_reached.add(route)

        cx, cy = _project_xy(stop_info["lat"], stop_info["lon"], origin["lat"], origin["lon"])

        remaining_min = minutes - travel_min
        radius_m = max(0, remaining_min) * WALK_SPEED_M_PER_MIN
        buffer_points.extend(_circle_points(cx, cy, radius_m))

    if not reachable:
        return {"error": "No reachable stops"}

    # Une seule enveloppe convexe sur TOUS les cercles de marche réunis
    # -> une seule zone globale, pas une zone par arrêt.
    hull = MultiPoint(buffer_points).convex_hull
    if hull.geom_type != "Polygon":
        # cas dégénéré (points alignés ou un seul point) : on force un petit polygone
        hull = hull.buffer(WALK_SPEED_M_PER_MIN)

    polygon_coords = [
        list(_unproject_xy(x, y, origin["lat"], origin["lon"])[::-1])  # (lat, lon) -> [lon, lat]
        for x, y in hull.exterior.coords
    ]
    coverage_km2 = round(hull.area / 1_000_000, 2)

    return {
        "polygon": polygon_coords,
        "reachable_stops": reachable,
        "origin": origin,
        "stops_reached": len(reachable),
        "routes_reached": len(routes_reached),
        "coverage_km2": coverage_km2,
        "count": len(reachable),
        "minutes": minutes,
    }


def haversine_m(lat1, lon1, lat2, lon2):
    R = 6371000
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


def walk_minutes(lat1, lon1, lat2, lon2):
    return max(1, round(haversine_m(lat1, lon1, lat2, lon2) / WALK_SPEED_M_PER_MIN))


def resolve_point(value: str, stop_lookup: dict):
    """value = "lat,lon" (clic carte) OU stop_id OU nom (partiel) d'arrêt."""
    if "," in value:
        try:
            lat_str, lon_str = value.split(",", 1)
            return {"lat": float(lat_str), "lon": float(lon_str), "name": value, "stop_id": None}
        except ValueError:
            pass

    if value in stop_lookup:
        s = stop_lookup[value]
        return {"lat": s["lat"], "lon": s["lon"], "name": s["name"], "stop_id": s["id"]}

    value_lower = value.lower().strip()

    # correspondance exacte
    for item in stop_lookup.values():
        if item["name"].lower() == value_lower:
            return {"lat": item["lat"], "lon": item["lon"], "name": item["name"], "stop_id": item["id"]}

    # correspondance partielle (le texte saisi est contenu dans le nom de l'arrêt)
    matches = [item for item in stop_lookup.values() if value_lower in item["name"].lower()]
    if matches:
        best = min(matches, key=lambda i: len(i["name"]))  # le nom le plus court = le plus pertinent
        return {"lat": best["lat"], "lon": best["lon"], "name": best["name"], "stop_id": best["id"]}

    return None

def find_nearest_stop(lat, lon, stop_lookup, max_distance_m=MAX_WALK_TO_STOP_M):
    best, best_dist = None, None
    for s in stop_lookup.values():
        d = haversine_m(lat, lon, s["lat"], s["lon"])
        if best_dist is None or d < best_dist:
            best, best_dist = s, d
    if best is None or best_dist > max_distance_m:
        return None, best_dist
    return best, best_dist


def _walk_only(origin, dest):
    mins = walk_minutes(origin["lat"], origin["lon"], dest["lat"], dest["lon"])
    return {
        "from": origin["name"], "to": dest["name"],
        "duration_min": mins, "transfers": 0, "walk_min": mins,
        "legs": [{
            "mode": "walk", "from": origin["name"], "to": dest["name"],
            "duration_min": mins,
            "geometry": [[origin["lon"], origin["lat"]], [dest["lon"], dest["lat"]]],
        }],
    }


def get_route_between_stops(start_value, end_value, route_lookup=None):
    G = build_graph()
    stops_df = pd.read_csv("data/stops.txt")

    stop_lookup = {}
    for _, row in stops_df.iterrows():
        stop_lookup[row["stop_id"]] = {
            "id": row["stop_id"], "name": row["stop_name"],
            "lat": float(row["stop_lat"]), "lon": float(row["stop_lon"]),
        }

    origin = resolve_point(start_value, stop_lookup)
    dest = resolve_point(end_value, stop_lookup)
    if not origin or not dest:
        return {"error": "Unknown location"}

    origin_stop, _ = (stop_lookup[origin["stop_id"]], 0) if origin["stop_id"] else find_nearest_stop(origin["lat"], origin["lon"], stop_lookup)
    dest_stop, _ = (stop_lookup[dest["stop_id"]], 0) if dest["stop_id"] else find_nearest_stop(dest["lat"], dest["lon"], stop_lookup)

    # Pas d'arrêt à portée de marche -> tout à pied
    if not origin_stop or not dest_stop:
        return _walk_only(origin, dest)

    try:
        path = nx.shortest_path(G, source=origin_stop["id"], target=dest_stop["id"], weight="weight")
    except nx.NetworkXNoPath:
        return _walk_only(origin, dest)  # pas de chemin en transport -> à pied
    except Exception as e:
        return {"error": str(e)}

    # Si le chemin tient en un seul arrêt (origin_stop == dest_stop), pas de leg transit
    if len(path) < 2:
        transit_legs = []
        transit_min = 0
    else:
        transit_legs = _build_transit_legs(G, path, stop_lookup, route_lookup)
        transit_min = sum(l["duration_min"] for l in transit_legs)

    transfers = max(0, len(transit_legs) - 1)

    legs = []
    walk_to = walk_minutes(origin["lat"], origin["lon"], origin_stop["lat"], origin_stop["lon"]) if origin["stop_id"] is None or origin["stop_id"] != origin_stop["id"] else 0
    walk_from = walk_minutes(dest_stop["lat"], dest_stop["lon"], dest["lat"], dest["lon"]) if dest["stop_id"] is None or dest["stop_id"] != dest_stop["id"] else 0

    if walk_to:
        legs.append({"mode": "walk", "from": origin["name"], "to": origin_stop["name"], "duration_min": walk_to,
                      "geometry": [[origin["lon"], origin["lat"]], [origin_stop["lon"], origin_stop["lat"]]]})

    legs.extend(transit_legs)

    if walk_from:
        legs.append({"mode": "walk", "from": dest_stop["name"], "to": dest["name"], "duration_min": walk_from,
                      "geometry": [[dest_stop["lon"], dest_stop["lat"]], [dest["lon"], dest["lat"]]]})

    # Cas limite : origin_stop == dest_stop et aucune marche -> tout à pied direct
    if not legs:
        return _walk_only(origin, dest)

    total_walk = walk_to + walk_from
    return {
        "from": origin["name"], "to": dest["name"],
        "duration_min": total_walk + transit_min, "transfers": transfers, "walk_min": total_walk,
        "legs": legs,
    }


def _route_prefix(trip_id) -> str:
    return str(trip_id).split("_")[0]


def _make_leg(route_prefix, stop_ids, duration_min, stop_lookup, route_lookup):
    geometry = [[stop_lookup[s]["lon"], stop_lookup[s]["lat"]] for s in stop_ids if s in stop_lookup]
    info = (route_lookup or {}).get(route_prefix, {})
    return {
        "mode": "transit",
        "route": info.get("short_name", route_prefix),
        "route_type": info.get("type", "bus"),
        "color": info.get("color", "#22d3ee"),
        "from": stop_lookup[stop_ids[0]]["name"],
        "to": stop_lookup[stop_ids[-1]]["name"],
        "duration_min": max(1, duration_min),
        "geometry": geometry,
    }


def _build_transit_legs(G, path, stop_lookup, route_lookup=None):
    """Découpe le chemin en tronçons consécutifs appartenant à la même ligne."""
    legs = []
    current_prefix = None
    current_stops = [path[0]]
    current_weight = 0

    for i in range(len(path) - 1):
        u, v = path[i], path[i + 1]
        edge = G[u][v]
        prefix = _route_prefix(edge["trip_id"])

        if current_prefix is None:
            current_prefix = prefix

        if prefix != current_prefix:
            legs.append(_make_leg(current_prefix, current_stops, current_weight, stop_lookup, route_lookup))
            current_prefix = prefix
            current_stops = [u]
            current_weight = 0

        current_stops.append(v)
        current_weight += edge["weight"]

    legs.append(_make_leg(current_prefix, current_stops, current_weight, stop_lookup, route_lookup))
    return legs