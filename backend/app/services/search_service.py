import pandas as pd


def _load_stop_lines():
    stop_times = pd.read_csv("data/stop_times.txt")
    route_map = {}
    for _, row in stop_times.iterrows():
        route = row["trip_id"].split("_")[0]
        route_map.setdefault(row["stop_id"], set()).add(route)
    return route_map


def search_stops(query: str):
    df = pd.read_csv("data/stops.txt")
    route_map = _load_stop_lines()

    q = query.strip().lower()
    results = []

    for _, row in df.iterrows():
        name = row["stop_name"]
        if q in name.lower():
            stop_id = row["stop_id"]
            lines = sorted(route_map.get(stop_id, set()))
            results.append({
                "id": stop_id,
                "name": name,
                "lat": float(row["stop_lat"]),
                "lon": float(row["stop_lon"]),
                "lines": lines,
            })

    return results


def search_all(query: str):
    stops = search_stops(query)
    routes_df = pd.read_csv("data/routes.txt")
    q = query.strip().lower()

    routes = []
    for _, row in routes_df.iterrows():
        if q in row["route_short_name"].lower() or q in row["route_long_name"].lower():
            routes.append({
                "id": row["route_id"],
                "short_name": row["route_short_name"],
                "long_name": row["route_long_name"],
                "type": "tram" if int(row["route_type"]) == 0 else "bus",
                "color": f"#{row['route_color']}",
            })

    return {
        "stops": stops,
        "routes": routes,
    }