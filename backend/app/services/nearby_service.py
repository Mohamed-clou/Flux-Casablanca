import pandas as pd
from math import radians, sin, cos, sqrt, atan2


def haversine(lat1, lon1, lat2, lon2):
    R = 6371000

    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)

    a = (
        sin(dlat / 2) ** 2
        + cos(radians(lat1))
        * cos(radians(lat2))
        * sin(dlon / 2) ** 2
    )

    c = 2 * atan2(sqrt(a), sqrt(1 - a))

    return R * c


def get_nearby_stops(lat, lon, limit=5):
    df = pd.read_csv("data/stops.txt")
    stop_times = pd.read_csv("data/stop_times.txt")

    route_map = {}
    for _, row in stop_times.iterrows():
        route = row["trip_id"].split("_")[0]
        route_map.setdefault(row["stop_id"], set()).add(route)

    results = []

    for _, row in df.iterrows():
        distance_m = int(haversine(lat, lon, row["stop_lat"], row["stop_lon"]))
        lines = sorted(route_map.get(row["stop_id"], set()))
        results.append({
            "id": row["stop_id"],
            "name": row["stop_name"],
            "lat": float(row["stop_lat"]),
            "lon": float(row["stop_lon"]),
            "distance_m": distance_m,
            "walk_min": max(1, round(distance_m / 80)),
            "lines": lines,
        })

    results.sort(key=lambda x: x["distance_m"])
    return results[:limit]