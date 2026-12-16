import pandas as pd


def _route_type_name(route_type):
    return "tram" if int(route_type) == 0 else "bus"


def load_stops():
    stops_df = pd.read_csv("data/stops.txt")
    stop_times_df = pd.read_csv("data/stop_times.txt")
    routes_df = pd.read_csv("data/routes.txt")

    route_types = {}
    for _, row in routes_df.iterrows():
        route_types[row["route_id"]] = _route_type_name(row["route_type"])

    line_map = {}
    for _, row in stop_times_df.iterrows():
        route = row["trip_id"].split("_")[0]
        line_map.setdefault(row["stop_id"], set()).add(route)

    stops = []
    for _, row in stops_df.iterrows():
        stop_id = row["stop_id"]
        route_codes = sorted(line_map.get(stop_id, set()))
        stop_type = "multi"
        if route_codes:
            stop_type = route_types.get(route_codes[0], "bus")
            if all(route_types.get(code, "bus") == stop_type for code in route_codes):
                stop_type = stop_type
            else:
                stop_type = "multi"

        stops.append({
            "id": stop_id,
            "name": row["stop_name"],
            "lat": float(row["stop_lat"]),
            "lon": float(row["stop_lon"]),
            "lines": route_codes,
            "type": stop_type,
        })

    return stops

def load_routes():
    routes_df = pd.read_csv("data/routes.txt")
    shapes_df = pd.read_csv("data/shapes.txt")

    routes = []
    shape_map = {}

    for _, row in shapes_df.iterrows():
        shape_map.setdefault(row["shape_id"], []).append([
            float(row["shape_pt_lon"]),
            float(row["shape_pt_lat"]),
        ])

    for _, row in routes_df.iterrows():
        route_id = row["route_id"]
        route_type = _route_type_name(row["route_type"])

        geometry = []
        for shape_id, coords in shape_map.items():
            if shape_id.startswith(route_id):
                geometry = coords
                break

        routes.append({
            "id": route_id,
            "short_name": row["route_short_name"],
            "long_name": row["route_long_name"],
            "type": route_type,
            "color": f"#{row['route_color']}",
            "geometry": geometry,
        })

    return routes

def load_shapes():
    df = pd.read_csv("data/shapes.txt")

    shapes = {}

    for _, row in df.iterrows():
        shape_id = row["shape_id"]

        if shape_id not in shapes:
            shapes[shape_id] = []

        shapes[shape_id].append([
            row["shape_pt_lon"],  # IMPORTANT GeoJSON = [lon, lat]
            row["shape_pt_lat"]
        ])

    return shapes

def load_stop_times():
    df = pd.read_csv("data/stop_times.txt")

    stop_times = df[[
        "trip_id",
        "arrival_time",
        "departure_time",
        "stop_id",
        "stop_sequence"
    ]].to_dict(orient="records")

    return stop_times

def get_lines_by_stop(stop_id):
    df = pd.read_csv("data/stop_times.txt")

    # filtrer les lignes qui passent par cet arrêt
    filtered = df[df["stop_id"] == stop_id]

    lines = set()

    for trip in filtered["trip_id"]:
        # extraire route depuis trip_id (ex: T1_D0_PEAK → T1)
        route = trip.split("_")[0]
        lines.add(route)

    return list(lines)

def get_lines_with_times(stop_id):
    stop_times_df = pd.read_csv("data/stop_times.txt")
    routes_df = pd.read_csv("data/routes.txt")

    routes = {}
    for _, row in routes_df.iterrows():
        routes[row["route_id"]] = {
            "route_type": "tram" if int(row["route_type"]) == 0 else "bus",
            "headsign": row["route_long_name"],
        }

    filtered = stop_times_df[stop_times_df["stop_id"] == stop_id]
    result = []

    for _, row in filtered.iterrows():
        route_id = row["trip_id"].split("_")[0]
        route_info = routes.get(route_id, {"route_type": "bus", "headsign": route_id})
        result.append({
            "route": route_id,
            "headsign": route_info["headsign"],
            "type": route_info["route_type"],
            "eta_min": max(1, min(20, int(row["stop_sequence"]) + 1)),
            "arrival_time": row["arrival_time"],
        })

    result.sort(key=lambda x: x["arrival_time"])
    return result

def search_stops(query):

    df = pd.read_csv("data/stops.txt")

    query = query.lower()

    filtered = df[
        df["stop_name"].str.lower().str.contains(query)
    ]

    return filtered[
        ["stop_id", "stop_name", "stop_lat", "stop_lon"]
    ].to_dict(orient="records")